import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
} from '@nestjs/common';

import { Roles } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { NoteDto, PhoneQuery } from './customers.dto.js';
import { CustomersService } from './customers.service.js';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Roles('reception', 'staff', 'owner')
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.customers.list(user);
  }

  // Must come before ':id'.
  @Roles('reception', 'owner')
  @Get('by-phone')
  byPhone(@CurrentUser() user: AuthUser, @Query() query: PhoneQuery) {
    return this.customers.findByPhone(user, query.phone);
  }

  /** A customer can open only their own record. */
  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.customers.get(user, id);
  }

  @Roles('staff', 'owner')
  @Put(':id/note')
  saveNote(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: NoteDto,
  ) {
    return this.customers.saveNote(user, id, body.note);
  }
}
