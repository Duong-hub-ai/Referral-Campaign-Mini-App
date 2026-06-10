import { BadRequestException, HttpException } from '@nestjs/common';
import { FraudService } from './fraud.service';
import { PrismaService } from '../../database/prisma.service';

describe('FraudService', () => {
  const prismaMock = {
    referral: { count: jest.fn() },
  };
  const service = new FraudService(prismaMock as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  describe('assertNotSelfReferral', () => {
    it('throws when the signup email matches the referrer email (case-insensitive)', () => {
      expect(() => service.assertNotSelfReferral('Alice@Example.com', 'alice@example.com')).toThrow(
        BadRequestException,
      );
    });

    it('passes for a different email', () => {
      expect(() => service.assertNotSelfReferral('bob@example.com', 'alice@example.com')).not.toThrow();
    });
  });

  describe('assertNotDisposableEmail', () => {
    it('throws for known disposable domains', () => {
      expect(() => service.assertNotDisposableEmail('x@mailinator.com')).toThrow(BadRequestException);
      expect(() => service.assertNotDisposableEmail('x@YOPMAIL.com')).toThrow(BadRequestException);
    });

    it('passes for regular domains', () => {
      expect(() => service.assertNotDisposableEmail('x@gmail.com')).not.toThrow();
    });
  });

  describe('assertVelocityWithinLimit', () => {
    it('throws 429 when the hourly signup limit for a link is reached', async () => {
      prismaMock.referral.count.mockResolvedValue(10);

      await expect(service.assertVelocityWithinLimit('c1', 'r1')).rejects.toThrow(HttpException);
      await expect(service.assertVelocityWithinLimit('c1', 'r1')).rejects.toMatchObject({
        status: 429,
      });
    });

    it('passes when under the limit', async () => {
      prismaMock.referral.count.mockResolvedValue(3);

      await expect(service.assertVelocityWithinLimit('c1', 'r1')).resolves.toBeUndefined();
    });
  });
});
