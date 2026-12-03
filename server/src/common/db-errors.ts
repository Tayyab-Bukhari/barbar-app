import { Prisma } from '../generated/prisma/client.js';

export const isUniqueViolation = (error: unknown, field?: string): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002' &&
  (field === undefined || JSON.stringify(error.meta ?? {}).includes(field));

/** Postgres exclusion constraint on overlapping bookings (see prisma/double-booking.sql). */
export const isOverlapViolation = (error: unknown): boolean =>
  (error instanceof Error || typeof error === 'object') &&
  `${(error as Error)?.message ?? ''} ${JSON.stringify((error as { meta?: unknown })?.meta ?? {})}`.includes(
    'Booking_no_overlap',
  );
