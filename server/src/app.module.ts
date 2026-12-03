import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthModule } from './auth/auth.module.js';
import { BillsController } from './bills/bills.controller.js';
import { BillsService } from './bills/bills.service.js';
import { BookingsController } from './bookings/bookings.controller.js';
import { BookingsService } from './bookings/bookings.service.js';
import { validateEnv } from './config/validate-env.js';
import { CustomersController } from './customers/customers.controller.js';
import { CustomersService } from './customers/customers.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SalonController } from './salon/salon.controller.js';
import { SalonService } from './salon/salon.service.js';
import { TeamController } from './team/team.controller.js';
import { TeamService } from './team/team.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      // Tests must use only the settings they pass in, never a developer's .env file.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
  ],
  controllers: [
    TeamController,
    SalonController,
    BookingsController,
    CustomersController,
    BillsController,
  ],
  providers: [
    TeamService,
    SalonService,
    BookingsService,
    CustomersService,
    BillsService,
  ],
})
export class AppModule {}
