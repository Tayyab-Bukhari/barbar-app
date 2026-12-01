import type { Booking, Slot, StaffMember } from '../entities';
import { type DayKey, MINUTE_MS, salonDateTime } from '../salon-time';

export const SLOT_STEP_MINUTES = 30;

const blocksChair = (booking: Booking) =>
  booking.status === 'upcoming' || booking.status === 'in-progress';

export function isStaffFree(
  bookings: readonly Booking[],
  staffId: string,
  startsAt: Date,
  durationMinutes: number,
): boolean {
  const start = startsAt.getTime();
  const end = start + durationMinutes * MINUTE_MS;

  return !bookings.some((booking) => {
    if (booking.staffId !== staffId || !blocksChair(booking)) return false;
    const otherStart = (booking.startedAt ?? booking.startsAt).getTime();
    return start < otherStart + booking.durationMinutes * MINUTE_MS && otherStart < end;
  });
}

export interface SlotQuery {
  readonly day: DayKey;
  readonly durationMinutes: number;
  /** `null` means any active stylist. */
  readonly staffId: string | null;
  readonly staff: readonly StaffMember[];
  readonly bookings: readonly Booking[];
  readonly openMinutes: number;
  readonly closeMinutes: number;
  readonly now: Date;
}

export const freeStaffAt = (query: SlotQuery, startsAt: Date): StaffMember | undefined =>
  query.staff.find(
    (member) =>
      member.active &&
      (query.staffId === null || member.id === query.staffId) &&
      isStaffFree(query.bookings, member.id, startsAt, query.durationMinutes),
  );

/** Every start time whose full duration ends by closing time. Past and full slots are unavailable. */
export function buildSlots(query: SlotQuery): Slot[] {
  const slots: Slot[] = [];
  if (query.durationMinutes <= 0) return slots;

  for (
    let minute = query.openMinutes;
    minute + query.durationMinutes <= query.closeMinutes;
    minute += SLOT_STEP_MINUTES
  ) {
    const startsAt = salonDateTime(query.day, minute);
    const available = startsAt > query.now && freeStaffAt(query, startsAt) !== undefined;
    slots.push({ startsAt, available });
  }
  return slots;
}
