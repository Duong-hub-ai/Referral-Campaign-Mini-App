import { Module } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { ReferrersController } from './referrers.controller';
import { ReferrersService } from './referrers.service';

@Module({
  controllers: [ReferrersController, PortalController],
  providers: [ReferrersService],
})
export class ReferrersModule {}
