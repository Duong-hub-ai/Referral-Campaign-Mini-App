import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQuery } from '../../common/dto/pagination.query';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReferrersService } from './referrers.service';
import { CreateReferrerDto } from './dto/create-referrer.dto';

@ApiTags('referrers')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('campaigns/:id/referrers')
export class ReferrersController {
  constructor(private readonly referrersService: ReferrersService) {}

  @Get()
  @ApiOperation({ summary: 'List referrers assigned to a campaign (paginated, searchable)' })
  findByCampaign(@Param('id') campaignId: string, @Query() query: PaginationQuery) {
    return this.referrersService.findByCampaign(campaignId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Add a referrer to a campaign (reuses existing referrer by email)' })
  addToCampaign(@Param('id') campaignId: string, @Body() dto: CreateReferrerDto) {
    return this.referrersService.addToCampaign(campaignId, dto);
  }
}
