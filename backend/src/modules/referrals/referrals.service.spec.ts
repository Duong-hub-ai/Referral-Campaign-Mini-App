import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ReferralsService } from './referrals.service';
import { FraudService } from './fraud.service';
import { RewardsService } from '../rewards/rewards.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../../database/prisma.service';

describe('ReferralsService', () => {
  let service: ReferralsService;

  const tx = {
    referral: { update: jest.fn() },
    reward: { create: jest.fn() },
  };

  const prismaMock = {
    referral: { findUnique: jest.fn(), create: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    campaign: { findUnique: jest.fn() },
    referrer: { findUnique: jest.fn() },
    campaignReferrer: { findUnique: jest.fn() },
    referralVisit: { create: jest.fn() },
    $transaction: jest.fn((callback: (tx: unknown) => unknown) => callback(tx)),
  };

  const notificationsMock = {
    notifyReferralSignedUp: jest.fn(),
    notifyReferralQualified: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prismaMock.referral.count.mockResolvedValue(0);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReferralsService,
        FraudService,
        { provide: RewardsService, useValue: new RewardsService(prismaMock as never) },
        { provide: NotificationsService, useValue: notificationsMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get(ReferralsService);
  });

  describe('qualify', () => {
    const signedUpReferral = {
      id: 'ref-1',
      status: 'SIGNED_UP',
      name: 'Bob',
      campaign: { name: 'Promo', referrerRewardType: 'CREDIT', referrerRewardValue: 25 },
      referrer: { name: 'Alice', email: 'alice@example.com' },
    };

    it('throws NotFoundException when the referral does not exist', async () => {
      prismaMock.referral.findUnique.mockResolvedValue(null);

      await expect(service.qualify('missing-id')).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException when the referral is already qualified', async () => {
      prismaMock.referral.findUnique.mockResolvedValue({ ...signedUpReferral, status: 'QUALIFIED' });

      await expect(service.qualify('ref-1')).rejects.toThrow(ConflictException);
    });

    it('qualifies a SIGNED_UP referral, creates a pending reward and notifies the referrer', async () => {
      prismaMock.referral.findUnique.mockResolvedValue(signedUpReferral);
      tx.referral.update.mockResolvedValue({
        id: 'ref-1',
        status: 'QUALIFIED',
        qualifiedAt: new Date(),
      });
      tx.reward.create.mockResolvedValue({
        id: 'rew-1',
        status: 'PENDING',
        type: 'CREDIT',
        value: 25,
      });

      const result = await service.qualify('ref-1');

      expect(tx.referral.update).toHaveBeenCalledWith({
        where: { id: 'ref-1' },
        data: expect.objectContaining({ status: 'QUALIFIED', qualifiedAt: expect.any(Date) }),
      });
      expect(tx.reward.create).toHaveBeenCalledWith({
        data: { referralId: 'ref-1', type: 'CREDIT', value: 25, status: 'PENDING' },
      });
      expect(result.status).toBe('QUALIFIED');
      expect(result.reward.status).toBe('PENDING');
      expect(notificationsMock.notifyReferralQualified).toHaveBeenCalledWith(
        expect.objectContaining({ referrerEmail: 'alice@example.com', rewardValue: 25 }),
      );
    });
  });

  describe('signup', () => {
    function mockValidLink(campaignStatus = 'ACTIVE') {
      prismaMock.campaign.findUnique.mockResolvedValue({
        id: 'c1',
        name: 'Promo',
        status: campaignStatus,
      });
      prismaMock.referrer.findUnique.mockResolvedValue({
        id: 'r1',
        name: 'Alice',
        email: 'alice@example.com',
      });
      prismaMock.campaignReferrer.findUnique.mockResolvedValue({ id: 'link-1' });
    }

    it('rejects signups for paused campaigns', async () => {
      mockValidLink('PAUSED');

      await expect(
        service.signup('paused-campaign', 'code', { name: 'Bob', email: 'bob@example.com' }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects signups for invalid campaign/referrer combinations', async () => {
      mockValidLink();
      prismaMock.campaignReferrer.findUnique.mockResolvedValue(null);

      await expect(
        service.signup('campaign', 'wrong-code', { name: 'Bob', email: 'bob@example.com' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects self-referrals', async () => {
      mockValidLink();

      await expect(
        service.signup('campaign', 'code', { name: 'Alice', email: 'alice@example.com' }),
      ).rejects.toThrow('You cannot sign up through your own referral link');
    });

    it('rejects disposable email addresses', async () => {
      mockValidLink();

      await expect(
        service.signup('campaign', 'code', { name: 'Bob', email: 'bob@mailinator.com' }),
      ).rejects.toThrow('Disposable email addresses are not allowed');
    });

    it('creates the referral and sends a notification on success', async () => {
      mockValidLink();
      prismaMock.referral.findUnique.mockResolvedValue(null);
      prismaMock.referral.create.mockResolvedValue({
        id: 'ref-9',
        name: 'Bob',
        email: 'bob@example.com',
        status: 'SIGNED_UP',
        createdAt: new Date(),
      });

      const result = await service.signup('campaign', 'code', {
        name: 'Bob',
        email: 'bob@example.com',
      });

      expect(result.status).toBe('SIGNED_UP');
      expect(notificationsMock.notifyReferralSignedUp).toHaveBeenCalledWith(
        expect.objectContaining({ referrerEmail: 'alice@example.com', refereeName: 'Bob' }),
      );
    });
  });
});
