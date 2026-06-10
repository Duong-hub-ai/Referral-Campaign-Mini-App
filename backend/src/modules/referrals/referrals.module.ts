import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RewardsModule } from '../rewards/rewards.module';
import { FraudService } from './fraud.service';
import { ReferralsController } from './referrals.controller';
import { ReferralsService } from './referrals.service';

@Module({
  imports: [RewardsModule, NotificationsModule],
  controllers: [ReferralsController],
  providers: [ReferralsService, FraudService],
})
export class ReferralsModule {}
