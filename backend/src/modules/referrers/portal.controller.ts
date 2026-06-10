import { Controller, ForbiddenException, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReferrersService } from './referrers.service';

@ApiTags('portal')
@ApiBearerAuth()
@Controller('me')
export class PortalController {
  constructor(private readonly referrersService: ReferrersService) {}

  @Roles('REFERRER')
  @Get('portal')
  @ApiOperation({ summary: 'Referrer portal: own campaigns, links, funnel stats and rewards' })
  getPortal(@CurrentUser() user: AuthUser) {
    if (!user.referrerId) {
      throw new ForbiddenException('No referrer profile is linked to this account');
    }
    return this.referrersService.getPortal(user.referrerId);
  }
}
