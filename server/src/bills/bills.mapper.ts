import type { Prisma } from '../generated/prisma/client.js';
import { SOURCE_OUT } from '../bookings/bookings.mapper.js';

export const billInclude = {
  lines: {
    select: { serviceId: true, name: true, price: true },
    orderBy: { name: 'asc' },
  },
  booking: {
    select: {
      customerId: true,
      staffId: true,
      source: true,
      customer: { select: { name: true } },
    },
  },
} satisfies Prisma.BillInclude;

export type BillRow = Prisma.BillGetPayload<{ include: typeof billInclude }>;

/** Shape the app expects (see src/core/domain/entities.ts `Bill`). */
export const toApiBill = (row: BillRow) => ({
  id: row.id,
  bookingId: row.bookingId,
  customerId: row.booking.customerId,
  customerName: row.booking.customer.name,
  staffId: row.booking.staffId,
  source: SOURCE_OUT[row.booking.source],
  lines: row.lines,
  total: row.total,
  method: row.method,
  transactionId: row.transactionId,
  commissionPercent: row.commissionPercent,
  paidAt: row.paidAt.toISOString(),
});
