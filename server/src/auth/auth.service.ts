import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';

import { MINUTE_MS } from '../common/salon-time.js';
import { isStrongPassword } from '../common/passwords.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './auth.dto.js';
import { type AuthUser, toSession } from './auth.types.js';
import { OtpSender } from './otp-sender.js';

const OTP_LIFETIME_MS = 5 * MINUTE_MS;
const OTP_RESEND_MS = 30_000;
const OTP_MAX_ATTEMPTS = 5;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 15 * MINUTE_MS;
const REFRESH_LIFETIME_MS = 30 * 24 * 60 * MINUTE_MS;

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly sender: OtpSender,
  ) {}

  // ---------- tokens ----------

  private async issueTokens(userId: string) {
    const refreshToken = randomBytes(32).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_LIFETIME_MS),
      },
    });
    return {
      accessToken: await this.jwt.signAsync({ sub: userId }),
      refreshToken,
    };
  }

  private async loadUser(userId: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        customer: { select: { id: true } },
        staff: { select: { id: true } },
      },
    });
    if (!user?.active) return null;
    return {
      id: user.id,
      salonId: user.salonId,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      customerId: user.customer?.id ?? null,
      staffId: user.staff?.id ?? null,
    };
  }

  private async sessionResponse(userId: string) {
    const user = await this.loadUser(userId);
    if (!user) throw new UnauthorizedException();
    return { ...(await this.issueTokens(userId)), session: toSession(user) };
  }

  // ---------- team (email and password) ----------

  async teamLogin({ email, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    // One answer for every cause, so emails cannot be probed.
    const refuse = () => new UnauthorizedException('Wrong email or password');
    if (!user?.active || user.role === 'customer' || !user.passwordHash)
      throw refuse();

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException(
        'Too many attempts. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!(await argon2.verify(user.passwordHash, password))) {
      const failures = user.failedLogins + 1;
      const lock = failures >= LOGIN_MAX_FAILURES;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins: lock ? 0 : failures,
          lockedUntil: lock ? new Date(Date.now() + LOGIN_LOCK_MS) : null,
        },
      });
      throw refuse();
    }
    if (user.failedLogins > 0 || user.lockedUntil) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
    }
    return this.sessionResponse(user.id);
  }

  async changePassword(user: AuthUser, newPassword: string) {
    if (user.role === 'customer') throw new ForbiddenException();
    if (!isStrongPassword(newPassword)) {
      throw new BadRequestException(
        'Use at least 8 characters with a letter and a number',
      );
    }
    const row = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    if (
      row.passwordHash &&
      (await argon2.verify(row.passwordHash, newPassword))
    ) {
      throw new BadRequestException('Choose a different password');
    }
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: await argon2.hash(newPassword),
          mustChangePassword: false,
        },
      }),
      // Signs out every other device.
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return this.sessionResponse(user.id);
  }

  // ---------- customers (mobile number and code) ----------

  private codeHash(phone: string, code: string) {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
      .update(`${phone}:${code}`)
      .digest('hex');
  }

  private async sendCode(phone: string, signUpName: string | null) {
    const existing = await this.prisma.otpCode.findUnique({ where: { phone } });
    if (
      existing &&
      Date.now() - existing.requestedAt.getTime() < OTP_RESEND_MS
    ) {
      throw new HttpException(
        'Wait a moment before asking for a new code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const devCode = this.config.get<string>('DEV_OTP_CODE');
    const code = devCode || randomInt(1_000_000).toString().padStart(6, '0');
    const now = new Date();
    const data = {
      codeHash: this.codeHash(phone, code),
      expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
      attempts: 0,
      requestedAt: now,
      signUpName,
    };
    await this.prisma.otpCode.upsert({
      where: { phone },
      update: data,
      create: { phone, ...data },
    });
    await this.sender.send(phone, code);
    return { sent: true };
  }

  /** Always answers the same way, whether or not an account exists. */
  requestOtp(phone: string) {
    return this.sendCode(phone, null);
  }

  signUp(name: string, phone: string) {
    return this.sendCode(phone, name.trim());
  }

  async verifyOtp(phone: string, code: string) {
    const row = await this.prisma.otpCode.findUnique({ where: { phone } });
    if (
      !row ||
      row.expiresAt < new Date() ||
      row.attempts >= OTP_MAX_ATTEMPTS
    ) {
      throw new BadRequestException('Code expired. Request a new one.');
    }
    if (row.codeHash !== this.codeHash(phone, code)) {
      await this.prisma.otpCode.update({
        where: { phone },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Wrong code');
    }
    await this.prisma.otpCode.delete({ where: { phone } });

    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) {
      if (!existing.active || existing.role !== 'customer')
        throw new ForbiddenException();
      return this.sessionResponse(existing.id);
    }
    if (!row.signUpName)
      throw new NotFoundException('No account for this number. Sign up first.');

    const salon = await this.prisma.salon.findFirstOrThrow();
    const userId = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          salonId: salon.id,
          name: row.signUpName!,
          role: 'customer',
          phone,
        },
      });
      // A customer added earlier as a walk-in keeps their history.
      const known = await tx.customer.findUnique({
        where: { salonId_phone: { salonId: salon.id, phone } },
      });
      if (known && !known.userId) {
        await tx.customer.update({
          where: { id: known.id },
          data: { userId: user.id },
        });
      } else if (!known) {
        await tx.customer.create({
          data: {
            salonId: salon.id,
            userId: user.id,
            name: row.signUpName!,
            phone,
          },
        });
      }
      return user.id;
    });
    return this.sessionResponse(userId);
  }

  // ---------- sessions ----------

  async refresh(refreshToken: string) {
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
    });
    if (!row) throw new UnauthorizedException();
    if (row.revokedAt) {
      // A used token came back: assume it was stolen and sign the user out everywhere.
      await this.prisma.refreshToken.updateMany({
        where: { userId: row.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException();
    }
    if (row.expiresAt < new Date()) throw new UnauthorizedException();

    const revoked = await this.prisma.refreshToken.updateMany({
      where: { id: row.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count !== 1) throw new UnauthorizedException();
    return this.sessionResponse(row.userId);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }
}
