import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import {
  CAMPAIGN_STATUSES,
  CampaignStatus,
  REFEREE_REWARD_TYPES,
  RefereeRewardType,
  REFERRER_REWARD_TYPES,
  ReferrerRewardType,
} from '../../../common/enums';

export class CreateCampaignDto {
  @ApiProperty({ example: 'Spring Promo 2026' })
  @IsString()
  @IsNotEmpty({ message: 'Campaign name is required' })
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'spring-promo-2026' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase letters, numbers and hyphens (e.g. "spring-promo")',
  })
  @MaxLength(80)
  slug: string;

  @ApiPropertyOptional({ enum: CAMPAIGN_STATUSES, default: 'ACTIVE' })
  @IsOptional()
  @IsIn(CAMPAIGN_STATUSES, { message: 'Status must be ACTIVE or PAUSED' })
  status?: CampaignStatus;

  @ApiProperty({ enum: REFERRER_REWARD_TYPES, example: 'CREDIT' })
  @IsIn(REFERRER_REWARD_TYPES, { message: 'Referrer reward type must be CREDIT or CASH' })
  referrerRewardType: ReferrerRewardType;

  @ApiProperty({ example: 25 })
  @IsNumber({}, { message: 'Referrer reward value must be a number' })
  @Min(0, { message: 'Referrer reward value cannot be negative' })
  referrerRewardValue: number;

  @ApiProperty({ enum: REFEREE_REWARD_TYPES, example: 'DISCOUNT' })
  @IsIn(REFEREE_REWARD_TYPES, { message: 'Referee reward type must be DISCOUNT, CREDIT or NONE' })
  refereeRewardType: RefereeRewardType;

  @ApiProperty({ example: 10 })
  @IsNumber({}, { message: 'Referee reward value must be a number' })
  @Min(0, { message: 'Referee reward value cannot be negative' })
  refereeRewardValue: number;
}
