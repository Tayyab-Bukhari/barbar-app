import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { AuthUser } from '../auth/auth.types.js';
import {
  canTransition,
  type ApiBookingStatus,
} from '../common/booking-status.js';
import { isOverlapViolation, isUniqueViolation } from '../common/db-errors.js';
import {
  dayKey,
  dayToDate,
  daysBetween,
  isValidDay,
  MINUTE_MS,
  salonDateTime,
} from '../common/salon-time.js';
import {
  buildSlots,
  freeStylistAt,
  isStaffFree,
  SLOT_STEP_MINUTES,
  type BusyWindow,
  type SlotQuery,
} from '../common/scheduling.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateBookingDto, WalkInDto } from './bookings.dto.js';
import { bookingInclude, STATUS_IN, toApiBooking } from './bookings.mapper.js';

const MAX_DAYS_AHEAD = 60;
const ACTIVE = ['upcoming', 'in_progress'] as const;

const firstName = (name: string) => {
  const [first = '', last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first;
};

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  private requireDay(day: string) {
    if (!isValidDay(day))
      throw new BadRequestException('day must be a real date like 2026-12-02');
  }

  private async activeServices(salonId: string, ids: readonly string[]) {
    const services = await this.prisma.service.findMany({
      where: { salonId, id: { in: [...ids] }, active: true },
    });
    if (services.length !== new Set(ids).size) {
      throw new BadRequestException('Choose services that are available');
    }
    return services;
  }

  private async busyWindows(
    salonId: string,
    day: string,
  ): Promise<BusyWindow[]> {
    const rows = await this.prisma.booking.findMany({
      where: { salonId, day: dayToDate(day), status: { in: [...ACTIVE] } },
      select: { staffId: true, startsAt: true, endsAt: true },
    });
    return rows;
  }

  private async stylists(salonId: string) {
    const staff = await this.prisma.staff.findMany({
      where: { salonId },
      select: { id: true, chair: true, user: { select: { active: true } } },
    });
    return staff.map((s) => ({
      id: s.id,
      chair: s.chair,
      active: s.user.active,
    }));
  }

  // ---------- reads ----------

  async listByDay(user: AuthUser, day: string) {
    this.requireDay(day);
    const rows = await this.prisma.booking.findMany({
      where: {
        salonId: user.salonId,
        day: dayToDate(day),
        ...(user.role === 'customer'
          ? { customerId: user.customerId ?? 'none' }
          : {}),
        ...(user.role === 'staff' ? { staffId: user.staffId ?? 'none' } : {}),
      },
      include: bookingInclude,
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toApiBooking);
  }

  async listSlots(
    user: AuthUser,
    day: string,
    serviceIds: string[],
    staffId?: string,
  ) {
    this.requireDay(day);
    const [salon, services, staff, busy] = await Promise.all([
      this.prisma.salon.findUniqueOrThrow({ where: { id: user.salonId } }),
      this.activeServices(user.salonId, serviceIds),
      this.stylists(user.salonId),
      this.busyWindows(user.salonId, day),
    ]);
    const slots = buildSlots({
      day,
      staffId: staffId ?? null,
      durationMinutes: services.reduce((sum, s) => sum + s.durationMinutes, 0),
      staff,
      busy,
      openMinutes: salon.openMinutes,
      closeMinutes: salon.closeMinutes,
      now: new Date(),
    });
    return slots.map((slot) => ({
      startsAt: slot.startsAt.toISOString(),
      available: slot.available,
    }));
  }

  async queue(user: AuthUser) {
    const rows = await this.prisma.booking.findMany({
      where: {
        salonId: user.salonId,
        day: dayToDate(dayKey(new Date())),
        status: { in: [...ACTIVE] },
      },
      include: bookingInclude,
    });
    return rows
      .sort(
        (a, b) =>
          Number(a.status === 'upcoming') - Number(b.status === 'upcoming') ||
          a.startsAt.getTime() - b.startsAt.getTime(),
      )
      .map((row) => ({
        token: row.token,
        isMine: user.customerId !== null && row.customerId === user.customerId,
        // Other customers appear by first name and initial only.
        displayName: firstName(row.customer.name),
        staffId: row.staffId,
        serviceIds: row.services.map((s) => s.serviceId),
        status:
          row.status === 'in_progress'
            ? ('in-progress' as const)
            : ('upcoming' as const),
        durationMinutes: Math.round(
          (row.endsAt.getTime() - row.startsAt.getTime()) / MINUTE_MS,
        ),
        startedAt: row.startedAt?.toISOString() ?? null,
      }));
  }

  // ---------- writes ----------

  private async insert(input: {
    salonId: string;
    customerId: string;
    staffId: string;
    startsAt: Date;
    endsAt: Date;
    source: 'booking' | 'walk_in';
    serviceIds: string[];
  }) {
    const day = dayToDate(dayKey(input.startsAt));
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const last = await this.prisma.booking.aggregate({
        where: { salonId: input.salonId, day },
        _max: { token: true },
      });
      try {
        const row = await this.prisma.booking.create({
          data: {
            salonId: input.salonId,
            customerId: input.customerId,
            staffId: input.staffId,
            startsAt: input.startsAt,
            endsAt: input.endsAt,
            day,
            token: (last._max.token ?? 0) + 1,
            source: input.source,
            services: {
              create: input.serviceIds.map((serviceId) => ({ serviceId })),
            },
          },
          include: bookingInclude,
        });
        return toApiBooking(row);
      } catch (error) {
        // The database is the final judge of overlaps and of duplicate daily tokens.
        if (isOverlapViolation(error))
          throw new ConflictException('Slot is no longer available');
        if (isUniqueViolation(error, 'token')) continue;
        throw error;
      }
    }
    throw new ConflictException('Please try again');
  }

  async create(user: AuthUser, dto: CreateBookingDto) {
    if (!user.customerId) throw new ForbiddenException();
    const [salon, services, staff] = await Promise.all([
      this.prisma.salon.findUniqueOrThrow({ where: { id: user.salonId } }),
      this.activeServices(user.salonId, dto.serviceIds),
      this.stylists(user.salonId),
    ]);
    const durationMinutes = services.reduce(
      (sum, s) => sum + s.durationMinutes,
      0,
    );
    const startsAt = new Date(dto.startsAt);
    const now = new Date();
    const day = dayKey(startsAt);
    const minute =
      (startsAt.getTime() - salonDateTime(day, 0).getTime()) / MINUTE_MS;

    if (!(startsAt > now))
      throw new BadRequestException('Choose a time in the future');
    if (daysBetween(dayKey(now), day) > MAX_DAYS_AHEAD)
      throw new BadRequestException('Too far ahead');
    if (
      !Number.isInteger(minute) ||
      minute < salon.openMinutes ||
      minute + durationMinutes > salon.closeMinutes ||
      (minute - salon.openMinutes) % SLOT_STEP_MINUTES !== 0
    ) {
      throw new BadRequestException('Not an available time slot');
    }

    const query: SlotQuery = {
      day,
      staffId: dto.staffId ?? null,
      durationMinutes,
      staff,
      busy: await this.busyWindows(user.salonId, day),
      openMinutes: salon.openMinutes,
      closeMinutes: salon.closeMinutes,
      now,
    };
    const chosen = freeStylistAt(query, startsAt);
    if (!chosen) throw new ConflictException('Slot is no longer available');

    return this.insert({
      salonId: user.salonId,
      customerId: user.customerId,
      staffId: chosen.id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationMinutes * MINUTE_MS),
      source: 'booking',
      serviceIds: services.map((s) => s.id),
    });
  }

  async addWalkIn(user: AuthUser, dto: WalkInDto) {
    const [salon, services, staff] = await Promise.all([
      this.prisma.salon.findUniqueOrThrow({ where: { id: user.salonId } }),
      this.activeServices(user.salonId, dto.serviceIds),
      this.stylists(user.salonId),
    ]);
    const stylist = staff.find((s) => s.id === dto.staffId && s.active);
    if (!stylist) throw new NotFoundException('Stylist not available');

    const now = new Date();
    const today = dayKey(now);
    let customer = await this.prisma.customer.findUnique({
      where: { salonId_phone: { salonId: user.salonId, phone: dto.phone } },
    });
    if (customer) {
      const queued = await this.prisma.booking.count({
        where: {
          customerId: customer.id,
          day: dayToDate(today),
          status: { in: [...ACTIVE] },
        },
      });
      if (queued > 0)
        throw new ConflictException('Customer is already in the queue');
    } else {
      if ((dto.name ?? '').trim().length < 2)
        throw new BadRequestException('Enter the customer name');
      customer = await this.prisma.customer.create({
        data: {
          salonId: user.salonId,
          name: dto.name!.trim(),
          phone: dto.phone,
        },
      });
    }

    // Earliest time this stylist has a gap long enough, never before opening.
    const durationMinutes = services.reduce(
      (sum, s) => sum + s.durationMinutes,
      0,
    );
    const busy = await this.busyWindows(user.salonId, today);
    const open = salonDateTime(today, salon.openMinutes);
    const close = salonDateTime(today, salon.closeMinutes);
    let start = new Date(Math.max(now.getTime(), open.getTime()));
    start = new Date(Math.ceil(start.getTime() / MINUTE_MS) * MINUTE_MS);
    while (!isStaffFree(busy, stylist.id, start, durationMinutes)) {
      start = new Date(start.getTime() + 5 * MINUTE_MS);
      if (start.getTime() + durationMinutes * MINUTE_MS > close.getTime())
        break;
    }
    const endsAt = new Date(start.getTime() + durationMinutes * MINUTE_MS);
    if (
      endsAt > close ||
      !isStaffFree(busy, stylist.id, start, durationMinutes)
    ) {
      throw new ConflictException('No free time left today for this stylist');
    }

    return this.insert({
      salonId: user.salonId,
      customerId: customer.id,
      staffId: stylist.id,
      startsAt: start,
      endsAt,
      source: 'walk_in',
      serviceIds: services.map((s) => s.id),
    });
  }

  async setStatus(user: AuthUser, id: string, next: ApiBookingStatus) {
    const booking = await this.prisma.booking.findFirst({
      where: { id, salonId: user.salonId },
      include: bookingInclude,
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (user.role === 'staff' && booking.staffId !== user.staffId)
      throw new ForbiddenException();

    const from = Object.entries(STATUS_IN).find(
      ([, value]) => value === booking.status,
    )![0] as ApiBookingStatus;
    if (!canTransition(from, next))
      throw new ConflictException('Status already changed');

    try {
      // Only moves the booking if nobody changed it in the meantime.
      const moved = await this.prisma.booking.updateMany({
        where: { id, status: booking.status },
        data: {
          status: STATUS_IN[next],
          ...(next === 'in-progress' ? { startedAt: new Date() } : {}),
        },
      });
      if (moved.count !== 1)
        throw new ConflictException('Status already changed');
    } catch (error) {
      // One customer in the chair at a time (unique index on in-progress bookings).
      if (isUniqueViolation(error))
        throw new ConflictException('Stylist is busy');
      throw error;
    }
    const updated = await this.prisma.booking.findUniqueOrThrow({
      where: { id },
      include: bookingInclude,
    });
    return toApiBooking(updated);
  }
}
