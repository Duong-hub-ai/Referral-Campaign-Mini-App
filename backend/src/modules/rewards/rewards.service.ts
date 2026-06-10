import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate, Paginated } from '../../common/dto/pagination.query';
import { PrismaService } from '../../database/prisma.service';
import { ListRewardsQuery } from './dto/list-rewards.query';

interface CreatePendingRewardParams {
  referralId: string;
  type: string;
  value: number;
}

/**
 * Reward lifecycle: PENDING -> APPROVED -> PAID.
 * Rewards are created when a referral qualifies and reviewed by an admin.
 */
@Injectable()
export class RewardsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a PENDING reward for a qualified referral. Accepts a transaction
   * client so qualification + reward creation stay atomic.
   */
  createPendingReward(tx: Prisma.TransactionClient, params: CreatePendingRewardParams) {
    return tx.reward.create({
      data: {
        referralId: params.referralId,
        type: params.type,
        value: params.value,
        status: 'PENDING',
      },
    });
  }

  async findAll(query: ListRewardsQuery): Promise<Paginated<unknown>> {
    const where: Prisma.RewardWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            referral: {
              OR: [{ name: { contains: query.search } }, { email: { contains: query.search } }],
            },
          }
        : {}),
    };

    const [rewards, total] = await this.prisma.$transaction([
      this.prisma.reward.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
        include: {
          referral: {
            select: {
              name: true,
              email: true,
              campaign: { select: { name: true } },
              referrer: { select: { name: true, email: true } },
            },
          },
        },
      }),
      this.prisma.reward.count({ where }),
    ]);

    const items = rewards.map((reward) => ({
      id: reward.id,
      status: reward.status,
      type: reward.type,
      value: reward.value,
      createdAt: reward.createdAt,
      approvedAt: reward.approvedAt,
      paidAt: reward.paidAt,
      referralName: reward.referral.name,
      referralEmail: reward.referral.email,
      campaignName: reward.referral.campaign.name,
      referrerName: reward.referral.referrer.name,
      referrerEmail: reward.referral.referrer.email,
    }));

    return paginate(items, total, query);
  }

  /** PENDING -> APPROVED. Any other transition is rejected. */
  async approve(id: string) {
    const reward = await this.findOne(id);
    if (reward.status !== 'PENDING') {
      throw new ConflictException(`Only pending rewards can be approved (current status: ${reward.status})`);
    }
    return this.prisma.reward.update({
      where: { id },
      data: { status: 'APPROVED', approvedAt: new Date() },
    });
  }

  /** APPROVED -> PAID. Any other transition is rejected. */
  async markPaid(id: string) {
    const reward = await this.findOne(id);
    if (reward.status !== 'APPROVED') {
      throw new ConflictException(`Only approved rewards can be marked as paid (current status: ${reward.status})`);
    }
    return this.prisma.reward.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date() },
    });
  }

  private async findOne(id: string) {
    const reward = await this.prisma.reward.findUnique({ where: { id } });
    if (!reward) {
      throw new NotFoundException(`Reward "${id}" was not found`);
    }
    return reward;
  }
}
