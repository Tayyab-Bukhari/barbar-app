import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';

import { isUniqueViolation } from '../common/db-errors.js';
import { temporaryPassword } from '../common/passwords.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { InviteDto } from './team.dto.js';

@Injectable()
export class TeamService {
  constructor(private readonly prisma: PrismaService) {}

  async list(owner: AuthUser) {
    const users = await this.prisma.user.findMany({
      where: { salonId: owner.salonId, role: { in: ['reception', 'staff'] } },
      include: { staff: { select: { id: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return users.map((user) => ({
      userId: user.id,
      name: user.name,
      email: user.email ?? '',
      role: user.role as 'reception' | 'staff',
      active: user.active,
      invitePending: user.mustChangePassword,
      staffId: user.staff?.id ?? null,
    }));
  }

  /**
   * The password is returned once so the owner can pass it on. Replace with an invitation email
   * when an email provider is added.
   */
  async invite(owner: AuthUser, dto: InviteDto) {
    if (dto.role === 'staff') {
      if (dto.chair < 1)
        throw new BadRequestException('Chair numbers start at 1');
      const taken = await this.prisma.staff.findFirst({
        where: {
          salonId: owner.salonId,
          chair: dto.chair,
          user: { active: true },
        },
      });
      if (taken) throw new ConflictException('This chair is already taken');
    }
    const password = temporaryPassword();
    try {
      await this.prisma.user.create({
        data: {
          salonId: owner.salonId,
          name: dto.name.trim(),
          role: dto.role,
          email: dto.email,
          passwordHash: await argon2.hash(password),
          mustChangePassword: true,
          staff:
            dto.role === 'staff'
              ? {
                  create: {
                    salonId: owner.salonId,
                    chair: dto.chair,
                    commissionPercent: dto.commissionPercent,
                  },
                }
              : undefined,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('This email is already used');
      throw error;
    }
    return { temporaryPassword: password };
  }

  private async member(owner: AuthUser, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        salonId: owner.salonId,
        role: { in: ['reception', 'staff'] },
      },
    });
    if (!user) throw new NotFoundException('Team member not found');
    return user;
  }

  async setActive(owner: AuthUser, userId: string, active: boolean) {
    await this.member(owner, userId);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { active } }),
      // Deactivation ends every session at once.
      ...(active
        ? []
        : [
            this.prisma.refreshToken.updateMany({
              where: { userId, revokedAt: null },
              data: { revokedAt: new Date() },
            }),
          ]),
    ]);
    return { ok: true };
  }

  async resetPassword(owner: AuthUser, userId: string) {
    await this.member(owner, userId);
    const password = temporaryPassword();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash: await argon2.hash(password),
          mustChangePassword: true,
          failedLogins: 0,
          lockedUntil: null,
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { temporaryPassword: password };
  }

  async setCommission(owner: AuthUser, staffId: string, percent: number) {
    const updated = await this.prisma.staff.updateMany({
      where: { id: staffId, salonId: owner.salonId },
      data: { commissionPercent: percent },
    });
    if (updated.count === 0) throw new NotFoundException('Stylist not found');
    return { ok: true };
  }
}
