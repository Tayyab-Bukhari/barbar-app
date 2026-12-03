import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';

import { Roles } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SalonDto, ServiceDto } from './salon.dto.js';
import { SalonService } from './salon.service.js';

@Controller()
export class SalonController {
  constructor(private readonly salon: SalonService) {}

  @Get('salon')
  getSalon(@CurrentUser() user: AuthUser) {
    return this.salon.getSalon(user);
  }

  @Roles('owner')
  @Put('salon')
  saveSalon(@CurrentUser() user: AuthUser, @Body() body: SalonDto) {
    return this.salon.saveSalon(user, body);
  }

  @Get('services')
  listServices(@CurrentUser() user: AuthUser) {
    return this.salon.listServices(user);
  }

  @Roles('owner')
  @Post('services')
  createService(@CurrentUser() user: AuthUser, @Body() body: ServiceDto) {
    return this.salon.createService(user, body);
  }

  @Roles('owner')
  @Put('services/:id')
  updateService(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ServiceDto,
  ) {
    return this.salon.updateService(user, id, body);
  }

  @Get('staff')
  listStaff(@CurrentUser() user: AuthUser) {
    return this.salon.listStaff(user);
  }
}
