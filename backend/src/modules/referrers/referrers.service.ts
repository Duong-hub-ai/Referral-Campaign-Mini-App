import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Prisma } from '@prisma/client';
import { paginate, Paginated, PaginationQuery } from '../../common/dto/pagination.query';
import { PrismaService } from '../../database/prisma.service';
import { CreateReferrerDto } from './dto/create-referrer.dto';

@Injectable()
export class ReferrersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByCampaign(campaignId: string, query: PaginationQuery): Promise<Paginated<unknown>> {
    await this.ensureCampaignExists(campaignId);

    const where: Prisma.CampaignReferrerWhereInput = {
      campaignId,
      ...(query.search
        ? {
            referrer: {
              OR: [{ name: { contains: query.search } }, { email: { contains: query.search } }],
            },
          }
        : {}),
    };

    const [assignments, total] = await this.prisma.$transaction([
      this.prisma.campaignReferrer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
        include: {
          referrer: {
            include: {
              _count: {
                select: {
                  referrals: { where: { campaignId } },
                  visits: { where: { campaignId } },
                },
              },
            },
          },
        },
      }),
      this.prisma.campaignReferrer.count({ where }),
    ]);

    const items = assignments.map((assignment) => ({
      id: assignment.referrer.id,
      name: assignment.referrer.name,
      email: assignment.referrer.email,
      referralCode: assignment.referrer.referralCode,
      assignedAt: assignment.createdAt,
      visits: assignment.referrer._count.visits,
      referrals: assignment.referrer._count.referrals,
    }));

    return paginate(items, total, query);
  }

  /**
   * Adds a referrer to a campaign. Referrers are global (one referral code
   * per person), so an existing email is reused and simply linked to the
   * campaign instead of creating a duplicate.
   */
  async addToCampaign(campaignId: string, dto: CreateReferrerDto) {
    await this.ensureCampaignExists(campaignId);

    const email = dto.email.toLowerCase();
    let referrer = await this.prisma.referrer.findUnique({ where: { email } });

    if (!referrer) {
      referrer = await this.prisma.referrer.create({
        data: { name: dto.name, email, referralCode: await this.generateUniqueCode() },
      });
    }

    const existingLink = await this.prisma.campaignReferrer.findUnique({
      where: { campaignId_referrerId: { campaignId, referrerId: referrer.id } },
    });
    if (existingLink) {
      throw new ConflictException(`${referrer.email} is already a referrer on this campaign`);
    }

    await this.prisma.campaignReferrer.create({
      data: { campaignId, referrerId: referrer.id },
    });

    return {
      id: referrer.id,
      name: referrer.name,
      email: referrer.email,
      referralCode: referrer.referralCode,
    };
  }

  /**
   * Referrer portal data: the referrer's campaigns, per-campaign link and
   * funnel stats, plus all rewards earned through their referrals.
   */
  async getPortal(referrerId: string) {
    const referrer = await this.prisma.referrer.findUnique({ where: { id: referrerId } });
    if (!referrer) {
      throw new NotFoundException('No referrer profile is linked to this account');
    }

    const assignments = await this.prisma.campaignReferrer.findMany({
      where: { referrerId },
      orderBy: { createdAt: 'desc' },
      include: { campaign: true },
    });

    const campaigns = await Promise.all(
      assignments.map(async ({ campaign }) => {
        const [visits, signups, qualified] = await this.prisma.$transaction([
          this.prisma.referralVisit.count({ where: { campaignId: campaign.id, referrerId } }),
          this.prisma.referral.count({ where: { campaignId: campaign.id, referrerId } }),
          this.prisma.referral.count({
            where: { campaignId: campaign.id, referrerId, status: 'QUALIFIED' },
          }),
        ]);

        return {
          id: campaign.id,
          name: campaign.name,
          slug: campaign.slug,
          status: campaign.status,
          referrerRewardType: campaign.referrerRewardType,
          referrerRewardValue: campaign.referrerRewardValue,
          linkPath: `/r/${campaign.slug}/${referrer.referralCode}`,
          visits,
          signups,
          qualified,
        };
      }),
    );

    const rewards = await this.prisma.reward.findMany({
      where: { referral: { referrerId } },
      orderBy: { createdAt: 'desc' },
      include: {
        referral: {
          select: { name: true, campaign: { select: { name: true } } },
        },
      },
    });

    return {
      referrer: {
        id: referrer.id,
        name: referrer.name,
        email: referrer.email,
        referralCode: referrer.referralCode,
      },
      campaigns,
      rewards: rewards.map((reward) => ({
        id: reward.id,
        status: reward.status,
        type: reward.type,
        value: reward.value,
        createdAt: reward.createdAt,
        approvedAt: reward.approvedAt,
        paidAt: reward.paidAt,
        referralName: reward.referral.name,
        campaignName: reward.referral.campaign.name,
      })),
    };
  }

  private async ensureCampaignExists(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) {
      throw new NotFoundException(`Campaign "${campaignId}" was not found`);
    }
    return campaign;
  }

  private async generateUniqueCode(): Promise<string> {
    // 8 hex chars ~ 4 billion combinations; retry on the unlikely collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomBytes(4).toString('hex');
      const existing = await this.prisma.referrer.findUnique({ where: { referralCode: code } });
      if (!existing) return code;
    }
    throw new ConflictException('Could not generate a unique referral code, please retry');
  }
}
