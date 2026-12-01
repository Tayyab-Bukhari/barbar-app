import type { Booking } from '@/core';

const counted = (booking: Booking) =>
  booking.status !== 'cancelled' && booking.status !== 'no-show';

export function summariseDay(bookings: readonly Booking[]) {
  const live = bookings.filter(counted);
  const walkIn = live.filter((b) => b.source === 'walk-in').length;
  return { total: live.length, walkIn, booked: live.length - walkIn };
}

export const busyStaffIds = (bookings: readonly Booking[]): Set<string> =>
  new Set(bookings.filter((b) => b.status === 'in-progress').map((b) => b.staffId));
