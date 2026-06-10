import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQuery } from '../../../common/dto/pagination.query';
import { REWARD_STATUSES, RewardStatus } from '../../../common/enums';

export class ListRewardsQuery extends PaginationQuery {
  @ApiPropertyOptional({ enum: REWARD_STATUSES })
  @IsOptional()
  @IsIn(REWARD_STATUSES, { message: 'Status must be PENDING, APPROVED or PAID' })
  status?: RewardStatus;
}
