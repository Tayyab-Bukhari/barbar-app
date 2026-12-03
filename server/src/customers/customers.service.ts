import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

const select = { id: true, name: true, phone: true, note: true } as const;

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Stylists see only customers who booked with them. */
  private scope(user: AuthUser) {
    return {
      salonId: user.salonId,
      ...(user.role === 'staff'
        ? { bookings: { some: { staffId: user.staffId ?? 'none' } } }
        : {}),
    };
  }

  list(user: AuthUser) {
    return this.prisma.customer.findMany({
      where: this.scope(user),
      select,
      orderBy: { name: 'asc' },
    });
  }

  async get(user: AuthUser, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where:
        user.role === 'customer'
          ? { id, salonId: user.salonId, userId: user.id }
          : { id, ...this.scope(user) },
      select,
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async findByPhone(user: AuthUser, phone: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { salonId_phone: { salonId: user.salonId, phone } },
      select,
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async saveNote(user: AuthUser, id: string, note: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, ...this.scope(user) },
      select: { id: true },
    });
    if (!customer) {
      const exists = await this.prisma.customer.count({
        where: { id, salonId: user.salonId },
      });
      if (exists > 0) throw new ForbiddenException();
      throw new NotFoundException('Customer not found');
    }
    await this.prisma.customer.update({
      where: { id },
      data: { note: note.trim() },
    });
    return { ok: true };
  }
}
