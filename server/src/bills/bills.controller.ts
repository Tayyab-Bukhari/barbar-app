import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import { Roles } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { PaymentDto, RangeQuery } from './bills.dto.js';
import { BillsService } from './bills.service.js';

@Controller()
export class BillsController {
  constructor(private readonly bills: BillsService) {}

  @Roles('reception', 'staff', 'owner')
  @Get('bills')
  list(@CurrentUser() user: AuthUser, @Query() query: RangeQuery) {
    return this.bills.listBetween(user, query.from, query.to);
  }

  @Get('customers/:id/bills')
  forCustomer(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bills.listForCustomer(user, id);
  }

  @Roles('reception', 'owner')
  @Post('bills')
  pay(@CurrentUser() user: AuthUser, @Body() body: PaymentDto) {
    return this.bills.recordPayment(user, body);
  }
}
