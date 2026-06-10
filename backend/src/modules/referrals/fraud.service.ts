import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

/** Domains commonly used for throwaway inboxes. A real system would use a maintained list/service. */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
  'yopmail.com',
  'throwawaymail.com',
  'getnada.com',
  'trashmail.com',
  'sharklasers.com',
]);

const MAX_SIGNUPS_PER_LINK_PER_HOUR = 10;

/**
 * Lightweight anti-fraud checks applied to public referral signups:
 * self-referral, disposable email domains, and per-link signup velocity.
 */
@Injectable()
export class FraudService {
  constructor(private readonly prisma: PrismaService) {}

  assertNotSelfReferral(signupEmail: string, referrerEmail: string): void {
    if (signupEmail.toLowerCase() === referrerEmail.toLowerCase()) {
      throw new BadRequestException('You cannot sign up through your own referral link');
    }
  }

  assertNotDisposableEmail(email: string): void {
    const domain = email.toLowerCase().split('@')[1] ?? '';
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
      throw new BadRequestException('Disposable email addresses are not allowed');
    }
  }

  async assertVelocityWithinLimit(campaignId: string, referrerId: string): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentSignups = await this.prisma.referral.count({
      where: { campaignId, referrerId, createdAt: { gte: oneHourAgo } },
    });

    if (recentSignups >= MAX_SIGNUPS_PER_LINK_PER_HOUR) {
      throw new HttpException(
        'Too many signups through this link right now, please try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
