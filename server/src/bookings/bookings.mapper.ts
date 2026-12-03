import type { Prisma } from '../generated/prisma/client.js';
import type {
  BookingSource,
  BookingStatus,
} from '../generated/prisma/enums.js';
import { MINUTE_MS } from '../common/salon-time.js';
import type { ApiBookingStatus } from '../common/booking-status.js';

export const bookingInclude = {
  customer: { select: { name: true } },
  services: { select: { serviceId: true } },
} satisfies Prisma.BookingInclude;

export type BookingRow = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

export const STATUS_OUT: Record<BookingStatus, ApiBookingStatus> = {
  upcoming: 'upcoming',
  in_progress: 'in-progress',
  done: 'done',
  cancelled: 'cancelled',
  no_show: 'no-show',
};

export const STATUS_IN: Record<ApiBookingStatus, BookingStatus> = {
  upcoming: 'upcoming',
  'in-progress': 'in_progress',
  done: 'done',
  cancelled: 'cancelled',
  'no-show': 'no_show',
};

export const SOURCE_OUT: Record<BookingSource, 'booking' | 'walk-in'> = {
  booking: 'booking',
  walk_in: 'walk-in',
};

/** Shape the app expects (see src/core/domain/entities.ts `Booking`). */
export const toApiBooking = (row: BookingRow) => ({
  id: row.id,
  customerId: row.customerId,
  customerName: row.customer.name,
  staffId: row.staffId,
  serviceIds: row.services.map((s) => s.serviceId),
  startsAt: row.startsAt.toISOString(),
  durationMinutes: Math.round(
    (row.endsAt.getTime() - row.startsAt.getTime()) / MINUTE_MS,
  ),
  startedAt: row.startedAt?.toISOString() ?? null,
  source: SOURCE_OUT[row.source],
  status: STATUS_OUT[row.status],
  token: row.token,
});
