import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReferralsService } from './referrals.service';
import { ListReferralsQuery } from './dto/list-referrals.query';
import { SignupDto } from './dto/signup.dto';

@ApiTags('referrals')
@Controller()
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Public()
  @Get('referrals/:campaignSlug/:referralCode')
  @ApiOperation({ summary: 'Resolve a public referral link and record a visit' })
  resolveLink(
    @Param('campaignSlug') campaignSlug: string,
    @Param('referralCode') referralCode: string,
    @Req() request: Request,
  ) {
    return this.referralsService.resolveLink(campaignSlug, referralCode, {
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    });
  }

  @Public()
  @Post('referrals/:campaignSlug/:referralCode/signup')
  @ApiOperation({ summary: 'Sign up through a referral link' })
  signup(
    @Param('campaignSlug') campaignSlug: string,
    @Param('referralCode') referralCode: string,
    @Body() dto: SignupDto,
  ) {
    return this.referralsService.signup(campaignSlug, referralCode, dto);
  }

  @Roles('ADMIN')
  @ApiBearerAuth()
  @Get('campaigns/:id/referrals')
  @ApiOperation({ summary: 'List referrals for a campaign (paginated, filterable)' })
  findByCampaign(@Param('id') campaignId: string, @Query() query: ListReferralsQuery) {
    return this.referralsService.findByCampaign(campaignId, query);
  }

  @Roles('ADMIN')
  @ApiBearerAuth()
  @Post('admin/referrals/:id/qualify')
  @ApiOperation({ summary: 'Qualify a referral and create its pending reward' })
  qualify(@Param('id') referralId: string) {
    return this.referralsService.qualify(referralId);
  }
}
