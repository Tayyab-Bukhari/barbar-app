import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { isUniqueViolation } from '../common/db-errors.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SalonDto, ServiceDto } from './salon.dto.js';

@Injectable()
export class SalonService {
  constructor(private readonly prisma: PrismaService) {}

  async getSalon(user: AuthUser) {
    const salon = await this.prisma.salon.findUniqueOrThrow({
      where: { id: user.salonId },
    });
    const staffOnly = user.role !== 'customer';
    return {
      name: salon.name,
      openMinutes: salon.openMinutes,
      closeMinutes: salon.closeMinutes,
      // Customers never need the merchant accounts.
      merchantTitle: staffOnly ? salon.merchantTitle : '',
      jazzCashTill: staffOnly ? salon.jazzCashTill : '',
      easypaisaTill: staffOnly ? salon.easypaisaTill : '',
    };
  }

  async saveSalon(user: AuthUser, dto: SalonDto) {
    if (dto.openMinutes >= dto.closeMinutes) {
      throw new BadRequestException('Opening time must be before closing time');
    }
    await this.prisma.salon.update({
      where: { id: user.salonId },
      data: {
        name: dto.name.trim(),
        openMinutes: dto.openMinutes,
        closeMinutes: dto.closeMinutes,
        merchantTitle: dto.merchantTitle.trim(),
        jazzCashTill: dto.jazzCashTill.trim(),
        easypaisaTill: dto.easypaisaTill.trim(),
      },
    });
    return { ok: true };
  }

  async listServices(user: AuthUser) {
    return this.prisma.service.findMany({
      where: { salonId: user.salonId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        price: true,
        durationMinutes: true,
        reminderAfterDays: true,
        active: true,
      },
    });
  }

  async createService(user: AuthUser, dto: ServiceDto) {
    try {
      return await this.prisma.service.create({
        data: {
          salonId: user.salonId,
          name: dto.name.trim(),
          price: dto.price,
          durationMinutes: dto.durationMinutes,
          reminderAfterDays: dto.reminderAfterDays ?? null,
          active: dto.active ?? true,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('A service with this name already exists');
      throw error;
    }
  }

  async updateService(user: AuthUser, id: string, dto: ServiceDto) {
    try {
      const updated = await this.prisma.service.updateMany({
        where: { id, salonId: user.salonId },
        data: {
          name: dto.name.trim(),
          price: dto.price,
          durationMinutes: dto.durationMinutes,
          reminderAfterDays: dto.reminderAfterDays ?? null,
          active: dto.active ?? true,
        },
      });
      if (updated.count === 0) throw new NotFoundException('Service not found');
      return { ok: true };
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('A service with this name already exists');
      throw error;
    }
  }

  async listStaff(user: AuthUser) {
    const staff = await this.prisma.staff.findMany({
      where: { salonId: user.salonId },
      include: { user: { select: { name: true, active: true } } },
      orderBy: { chair: 'asc' },
    });
    return staff
      .filter((member) => user.role !== 'customer' || member.user.active)
      .map((member) => ({
        id: member.id,
        name: member.user.name,
        chair: member.chair,
        // Commission rates are private to the salon team.
        commissionPercent:
          user.role === 'customer' ? 0 : member.commissionPercent,
        active: member.user.active,
      }));
  }
}
