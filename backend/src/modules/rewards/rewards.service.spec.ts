import { ConflictException, NotFoundException } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { PrismaService } from '../../database/prisma.service';

describe('RewardsService lifecycle', () => {
  const prismaMock = {
    reward: { findUnique: jest.fn(), update: jest.fn() },
  };
  const service = new RewardsService(prismaMock as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.reward.update.mockImplementation(({ data }: { data: object }) =>
      Promise.resolve({ id: 'rew-1', ...data }),
    );
  });

  describe('approve', () => {
    it('approves a PENDING reward and sets approvedAt', async () => {
      prismaMock.reward.findUnique.mockResolvedValue({ id: 'rew-1', status: 'PENDING' });

      const result = await service.approve('rew-1');

      expect(prismaMock.reward.update).toHaveBeenCalledWith({
        where: { id: 'rew-1' },
        data: expect.objectContaining({ status: 'APPROVED', approvedAt: expect.any(Date) }),
      });
      expect(result.status).toBe('APPROVED');
    });

    it('rejects approving a reward that is not PENDING', async () => {
      prismaMock.reward.findUnique.mockResolvedValue({ id: 'rew-1', status: 'PAID' });

      await expect(service.approve('rew-1')).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException for a missing reward', async () => {
      prismaMock.reward.findUnique.mockResolvedValue(null);

      await expect(service.approve('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('markPaid', () => {
    it('pays an APPROVED reward and sets paidAt', async () => {
      prismaMock.reward.findUnique.mockResolvedValue({ id: 'rew-1', status: 'APPROVED' });

      const result = await service.markPaid('rew-1');

      expect(result.status).toBe('PAID');
    });

    it('rejects paying a reward that was never approved', async () => {
      prismaMock.reward.findUnique.mockResolvedValue({ id: 'rew-1', status: 'PENDING' });

      await expect(service.markPaid('rew-1')).rejects.toThrow(ConflictException);
    });
  });
});
