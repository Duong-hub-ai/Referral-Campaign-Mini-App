import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { ListRewardsQuery } from './dto/list-rewards.query';
import { RewardsService } from './rewards.service';

@ApiTags('rewards')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin/rewards')
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @Get()
  @ApiOperation({ summary: 'List rewards for the admin review queue (paginated, filterable)' })
  findAll(@Query() query: ListRewardsQuery) {
    return this.rewardsService.findAll(query);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve a pending reward' })
  approve(@Param('id') id: string) {
    return this.rewardsService.approve(id);
  }

  @Post(':id/pay')
  @ApiOperation({ summary: 'Mark an approved reward as paid' })
  markPaid(@Param('id') id: string) {
    return this.rewardsService.markPaid(id);
  }
}
