import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { AllowTemporaryPassword, Public } from './auth.guard.js';
import {
  LoginDto,
  PasswordDto,
  PhoneDto,
  RefreshDto,
  SignUpDto,
  VerifyOtpDto,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { type AuthUser, toSession } from './auth.types.js';
import { CurrentUser } from './current-user.decorator.js';

const PER_MINUTE = (limit: number) => ({ default: { limit, ttl: 60_000 } });

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(PER_MINUTE(5))
  @Post('team/login')
  @HttpCode(200)
  teamLogin(@Body() body: LoginDto) {
    return this.auth.teamLogin(body);
  }

  @Public()
  @Throttle(PER_MINUTE(5))
  @Post('customer/otp')
  @HttpCode(200)
  requestOtp(@Body() body: PhoneDto) {
    return this.auth.requestOtp(body.phone);
  }

  @Public()
  @Throttle(PER_MINUTE(5))
  @Post('customer/signup')
  @HttpCode(200)
  signUp(@Body() body: SignUpDto) {
    return this.auth.signUp(body.name, body.phone);
  }

  @Public()
  @Throttle(PER_MINUTE(10))
  @Post('customer/verify')
  @HttpCode(200)
  verify(@Body() body: VerifyOtpDto) {
    return this.auth.verifyOtp(body.phone, body.code);
  }

  @Public()
  @Throttle(PER_MINUTE(30))
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() body: RefreshDto) {
    return this.auth.refresh(body.refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Body() body: RefreshDto) {
    return this.auth.logout(body.refreshToken);
  }

  @AllowTemporaryPassword()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return toSession(user);
  }

  @AllowTemporaryPassword()
  @Throttle(PER_MINUTE(10))
  @Post('password')
  @HttpCode(200)
  changePassword(@CurrentUser() user: AuthUser, @Body() body: PasswordDto) {
    return this.auth.changePassword(user, body.newPassword);
  }
}
