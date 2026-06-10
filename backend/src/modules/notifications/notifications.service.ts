import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

interface ReferralEmailContext {
  referrerName: string;
  referrerEmail: string;
  refereeName: string;
  campaignName: string;
}

interface RewardEmailContext extends ReferralEmailContext {
  rewardType: string;
  rewardValue: number;
}

/**
 * Sends transactional emails over SMTP (MailHog in docker-compose).
 * Failures are logged and never break the main flow — losing an email
 * must not lose a signup.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.from = config.get<string>('MAIL_FROM', 'Referral Campaigns <no-reply@referral.local>');
    this.transporter = nodemailer.createTransport({
      host: config.get<string>('SMTP_HOST', 'localhost'),
      port: config.get<number>('SMTP_PORT', 1025),
      secure: false,
    });
  }

  notifyReferralSignedUp(context: ReferralEmailContext): void {
    this.send({
      to: context.referrerEmail,
      subject: `${context.refereeName} signed up through your referral link`,
      text: [
        `Hi ${context.referrerName},`,
        '',
        `Good news — ${context.refereeName} just signed up for "${context.campaignName}" using your referral link.`,
        'You will be notified again once the referral qualifies for a reward.',
      ].join('\n'),
    });
  }

  notifyReferralQualified(context: RewardEmailContext): void {
    this.send({
      to: context.referrerEmail,
      subject: `You earned a reward for referring ${context.refereeName}`,
      text: [
        `Hi ${context.referrerName},`,
        '',
        `Your referral ${context.refereeName} on "${context.campaignName}" has qualified.`,
        `A pending reward of ${context.rewardValue} (${context.rewardType}) was created and is awaiting review.`,
      ].join('\n'),
    });
  }

  private send(mail: { to: string; subject: string; text: string }): void {
    // Fire-and-forget: callers must never await or fail on email delivery.
    this.transporter
      .sendMail({ from: this.from, ...mail })
      .then(() => this.logger.log(`Email sent to ${mail.to}: ${mail.subject}`))
      .catch((error: Error) =>
        this.logger.warn(`Email to ${mail.to} failed (is SMTP/MailHog running?): ${error.message}`),
      );
  }
}
