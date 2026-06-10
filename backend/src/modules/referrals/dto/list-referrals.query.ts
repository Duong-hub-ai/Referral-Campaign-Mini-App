import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQuery } from '../../../common/dto/pagination.query';
import { REFERRAL_STATUSES, ReferralStatus } from '../../../common/enums';

export class ListReferralsQuery extends PaginationQuery {
  @ApiPropertyOptional({ enum: REFERRAL_STATUSES })
  @IsOptional()
  @IsIn(REFERRAL_STATUSES, { message: 'Status must be SIGNED_UP or QUALIFIED' })
  status?: ReferralStatus;
}
