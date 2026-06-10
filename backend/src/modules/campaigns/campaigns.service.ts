import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.campaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { referrals: true, campaignReferrers: true } },
      },
    });
  }

  async findOne(id: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id } });
    if (!campaign) {
      throw new NotFoundException(`Campaign "${id}" was not found`);
    }
    return campaign;
  }

  create(dto: CreateCampaignDto) {
    return this.prisma.campaign.create({
      data: {
        ...dto,
        status: dto.status ?? 'ACTIVE',
        // A "NONE" referee reward never carries a value.
        refereeRewardValue: dto.refereeRewardType === 'NONE' ? 0 : dto.refereeRewardValue,
      },
    });
  }

  async update(id: string, dto: UpdateCampaignDto) {
    await this.findOne(id);
    return this.prisma.campaign.update({ where: { id }, data: dto });
  }

  async getStats(id: string) {
    await this.findOne(id);

    const [visits, uniqueVisitorRows, signups, qualified, pendingRewards] =
      await this.prisma.$transaction([
        this.prisma.referralVisit.count({ where: { campaignId: id } }),
        this.prisma.referralVisit.findMany({
          where: { campaignId: id, visitorId: { not: null } },
          distinct: ['visitorId'],
          select: { visitorId: true },
        }),
        this.prisma.referral.count({ where: { campaignId: id } }),
        this.prisma.referral.count({ where: { campaignId: id, status: 'QUALIFIED' } }),
        this.prisma.reward.count({
          where: { status: 'PENDING', referral: { campaignId: id } },
        }),
      ]);

    return {
      visits,
      uniqueVisitors: uniqueVisitorRows.length,
      signups,
      qualified,
      pendingRewards,
      // Visit -> signup conversion, as a percentage rounded to one decimal.
      conversionRate: visits > 0 ? Math.round((signups / visits) * 1000) / 10 : 0,
    };
  }
}
