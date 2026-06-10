import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { Prisma } from '@prisma/client';
import { paginate, Paginated } from '../../common/dto/pagination.query';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RewardsService } from '../rewards/rewards.service';
import { FraudService } from './fraud.service';
import { ListReferralsQuery } from './dto/list-referrals.query';
import { SignupDto } from './dto/signup.dto';

export interface VisitorContext {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rewardsService: RewardsService,
    private readonly fraudService: FraudService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Resolves a public referral link. The link is only valid when the
   * campaign slug exists, the referral code exists, AND the referrer is
   * assigned to that campaign. A visit (with an anonymous visitor
   * fingerprint for unique-visitor stats) is recorded for active campaigns.
   */
  async resolveLink(campaignSlug: string, referralCode: string, visitor: VisitorContext = {}) {
    const { campaign, referrer } = await this.findValidLink(campaignSlug, referralCode);

    if (campaign.status === 'ACTIVE') {
      await this.prisma.referralVisit.create({
        data: {
          campaignId: campaign.id,
          referrerId: referrer.id,
          visitorId: this.fingerprintVisitor(visitor),
        },
      });
    }

    return {
      campaign: {
        name: campaign.name,
        slug: campaign.slug,
        status: campaign.status,
        refereeRewardType: campaign.refereeRewardType,
        refereeRewardValue: campaign.refereeRewardValue,
      },
      referrer: { name: referrer.name },
    };
  }

  async signup(campaignSlug: string, referralCode: string, dto: SignupDto) {
    const { campaign, referrer } = await this.findValidLink(campaignSlug, referralCode);

    if (campaign.status !== 'ACTIVE') {
      throw new ConflictException('This campaign is currently paused and not accepting signups');
    }

    const email = dto.email.toLowerCase();

    // Anti-fraud checks (cheap checks first, then the database query).
    this.fraudService.assertNotSelfReferral(email, referrer.email);
    this.fraudService.assertNotDisposableEmail(email);
    await this.fraudService.assertVelocityWithinLimit(campaign.id, referrer.id);

    const existing = await this.prisma.referral.findUnique({
      where: { campaignId_email: { campaignId: campaign.id, email } },
    });
    if (existing) {
      throw new ConflictException('This email has already signed up for this campaign');
    }

    const referral = await this.prisma.referral.create({
      data: {
        campaignId: campaign.id,
        referrerId: referrer.id,
        name: dto.name,
        email,
        status: 'SIGNED_UP',
      },
    });

    this.notificationsService.notifyReferralSignedUp({
      referrerName: referrer.name,
      referrerEmail: referrer.email,
      refereeName: referral.name,
      campaignName: campaign.name,
    });

    return {
      id: referral.id,
      name: referral.name,
      email: referral.email,
      status: referral.status,
      createdAt: referral.createdAt,
    };
  }

  async findByCampaign(campaignId: string, query: ListReferralsQuery): Promise<Paginated<unknown>> {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) {
      throw new NotFoundException(`Campaign "${campaignId}" was not found`);
    }

    const where: Prisma.ReferralWhereInput = {
      campaignId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [{ name: { contains: query.search } }, { email: { contains: query.search } }],
          }
        : {}),
    };

    const [referrals, total] = await this.prisma.$transaction([
      this.prisma.referral.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
        include: {
          referrer: { select: { name: true } },
          reward: { select: { id: true, status: true, type: true, value: true } },
        },
      }),
      this.prisma.referral.count({ where }),
    ]);

    const items = referrals.map((referral) => ({
      id: referral.id,
      name: referral.name,
      email: referral.email,
      status: referral.status,
      createdAt: referral.createdAt,
      qualifiedAt: referral.qualifiedAt,
      referrerName: referral.referrer.name,
      reward: referral.reward,
    }));

    return paginate(items, total, query);
  }

  /**
   * Qualifies a SIGNED_UP referral and creates its PENDING reward in a
   * single transaction. Qualifying twice is rejected.
   */
  async qualify(referralId: string) {
    const referral = await this.prisma.referral.findUnique({
      where: { id: referralId },
      include: { campaign: true, referrer: true },
    });
    if (!referral) {
      throw new NotFoundException(`Referral "${referralId}" was not found`);
    }
    if (referral.status === 'QUALIFIED') {
      throw new ConflictException('This referral has already been qualified');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.referral.update({
        where: { id: referral.id },
        data: { status: 'QUALIFIED', qualifiedAt: new Date() },
      });

      const reward = await this.rewardsService.createPendingReward(tx, {
        referralId: referral.id,
        type: referral.campaign.referrerRewardType,
        value: referral.campaign.referrerRewardValue,
      });

      return {
        id: updated.id,
        status: updated.status,
        qualifiedAt: updated.qualifiedAt,
        reward: { id: reward.id, status: reward.status, type: reward.type, value: reward.value },
      };
    });

    this.notificationsService.notifyReferralQualified({
      referrerName: referral.referrer.name,
      referrerEmail: referral.referrer.email,
      refereeName: referral.name,
      campaignName: referral.campaign.name,
      rewardType: result.reward.type,
      rewardValue: result.reward.value,
    });

    return result;
  }

  private fingerprintVisitor(visitor: VisitorContext): string | null {
    if (!visitor.ip && !visitor.userAgent) return null;
    return createHash('sha256')
      .update(`${visitor.ip ?? ''}|${visitor.userAgent ?? ''}`)
      .digest('hex')
      .slice(0, 16);
  }

  private async findValidLink(campaignSlug: string, referralCode: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { slug: campaignSlug } });
    const referrer = await this.prisma.referrer.findUnique({ where: { referralCode } });

    if (!campaign || !referrer) {
      throw new NotFoundException('This referral link is not valid');
    }

    const link = await this.prisma.campaignReferrer.findUnique({
      where: { campaignId_referrerId: { campaignId: campaign.id, referrerId: referrer.id } },
    });
    if (!link) {
      throw new NotFoundException('This referral link is not valid');
    }

    return { campaign, referrer };
  }
}
