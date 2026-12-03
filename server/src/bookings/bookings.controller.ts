import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { Roles } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import {
  CreateBookingDto,
  DayQuery,
  SlotsQuery,
  StatusDto,
  WalkInDto,
} from './bookings.dto.js';
import { BookingsService } from './bookings.service.js';

@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /** Customers and staff receive only their own bookings. */
  @Get('bookings')
  list(@CurrentUser() user: AuthUser, @Query() query: DayQuery) {
    return this.bookings.listByDay(user, query.day);
  }

  @Roles('customer', 'reception', 'owner')
  @Get('bookings/slots')
  slots(@CurrentUser() user: AuthUser, @Query() query: SlotsQuery) {
    return this.bookings.listSlots(
      user,
      query.day,
      query.serviceIds,
      query.staffId,
    );
  }

  @Get('queue')
  queue(@CurrentUser() user: AuthUser) {
    return this.bookings.queue(user);
  }

  @Roles('customer')
  @Post('bookings')
  create(@CurrentUser() user: AuthUser, @Body() body: CreateBookingDto) {
    return this.bookings.create(user, body);
  }

  @Roles('reception', 'owner')
  @Post('bookings/walk-in')
  walkIn(@CurrentUser() user: AuthUser, @Body() body: WalkInDto) {
    return this.bookings.addWalkIn(user, body);
  }

  @Roles('reception', 'staff', 'owner')
  @Patch('bookings/:id/status')
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: StatusDto,
  ) {
    return this.bookings.setStatus(user, id, body.status);
  }
}
