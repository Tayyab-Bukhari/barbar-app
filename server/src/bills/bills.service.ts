import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { AuthUser } from '../auth/auth.types.js';
import { isUniqueViolation } from '../common/db-errors.js';
import {
  addDays,
  daysBetween,
  isValidDay,
  salonDateTime,
} from '../common/salon-time.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { billInclude, toApiBill } from './bills.mapper.js';
import type { PaymentDto } from './bills.dto.js';

const MAX_RANGE_DAYS = 366;
const MIN_TRANSACTION_ID_LENGTH = 6;

@Injectable()
export class BillsService {
  constructor(private readonly prisma: PrismaService) {}

  async listBetween(user: AuthUser, from: string, to: string) {
    if (!isValidDay(from) || !isValidDay(to) || from > to) {
      throw new BadRequestException('Choose a valid date range');
    }
    if (daysBetween(from, to) > MAX_RANGE_DAYS)
      throw new BadRequestException('Date range is too long');

    const rows = await this.prisma.bill.findMany({
      where: {
        paidAt: {
          gte: salonDateTime(from, 0),
          lt: salonDateTime(addDays(to, 1), 0),
        },
        booking: {
          salonId: user.salonId,
          // Stylists see only their own work.
          ...(user.role === 'staff' ? { staffId: user.staffId ?? 'none' } : {}),
        },
      },
      include: billInclude,
      orderBy: { paidAt: 'asc' },
    });
    return rows.map(toApiBill);
  }

  async listForCustomer(user: AuthUser, customerId: string) {
    if (user.role === 'customer' && user.customerId !== customerId) return [];
    const rows = await this.prisma.bill.findMany({
      where: {
        booking: {
          salonId: user.salonId,
          customerId,
          ...(user.role === 'staff' ? { staffId: user.staffId ?? 'none' } : {}),
        },
      },
      include: billInclude,
      orderBy: { paidAt: 'desc' },
    });
    return rows.map(toApiBill);
  }

  /**
   * Totals and commission come from the server's own prices, never from the app. Wallet payments
   * are confirmed by reception, who enters the transaction ID shown in the merchant app or SMS.
   */
  async recordPayment(user: AuthUser, dto: PaymentDto) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: dto.bookingId, salonId: user.salonId },
      include: {
        services: { select: { serviceId: true } },
        staff: true,
        bill: { select: { id: true } },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'done')
      throw new ConflictException('Service is not finished');
    if (booking.bill) throw new ConflictException('Already paid');

    const reference = dto.method === 'cash' ? null : (dto.transactionId ?? '');
    if (reference !== null && reference.length < MIN_TRANSACTION_ID_LENGTH) {
      throw new BadRequestException('Enter the wallet transaction ID');
    }

    const ids = [
      ...new Set([
        ...booking.services.map((s) => s.serviceId),
        ...dto.extraServiceIds,
      ]),
    ];
    const services = await this.prisma.service.findMany({
      where: { salonId: user.salonId, id: { in: ids } },
    });
    if (services.length !== ids.length)
      throw new BadRequestException('Unknown service');

    try {
      const bill = await this.prisma.bill.create({
        data: {
          bookingId: booking.id,
          total: services.reduce((sum, s) => sum + s.price, 0),
          method: dto.method,
          transactionId: reference,
          // Saved with the bill, so later rate changes never rewrite past commission.
          commissionPercent: booking.staff.commissionPercent,
          lines: {
            create: services.map((s) => ({
              serviceId: s.id,
              name: s.name,
              price: s.price,
            })),
          },
        },
        include: billInclude,
      });
      return toApiBill(bill);
    } catch (error) {
      if (isUniqueViolation(error, 'transactionId')) {
        throw new ConflictException('This transaction ID was already used');
      }
      if (isUniqueViolation(error, 'bookingId'))
        throw new ConflictException('Already paid');
      throw error;
    }
  }
}
