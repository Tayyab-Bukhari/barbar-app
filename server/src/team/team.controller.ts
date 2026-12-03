import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';

import { Roles } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ActiveDto, CommissionDto, InviteDto } from './team.dto.js';
import { TeamService } from './team.service.js';

@Roles('owner')
@Controller('team')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get()
  list(@CurrentUser() owner: AuthUser) {
    return this.team.list(owner);
  }

  @Post()
  invite(@CurrentUser() owner: AuthUser, @Body() body: InviteDto) {
    return this.team.invite(owner, body);
  }

  @Patch(':userId')
  setActive(
    @CurrentUser() owner: AuthUser,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() body: ActiveDto,
  ) {
    return this.team.setActive(owner, userId, body.active);
  }

  @Post(':userId/reset-password')
  @HttpCode(200)
  resetPassword(
    @CurrentUser() owner: AuthUser,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.team.resetPassword(owner, userId);
  }

  @Put('staff/:staffId/commission')
  setCommission(
    @CurrentUser() owner: AuthUser,
    @Param('staffId', ParseUUIDPipe) staffId: string,
    @Body() body: CommissionDto,
  ) {
    return this.team.setCommission(owner, staffId, body.percent);
  }
}
