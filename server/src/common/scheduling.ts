import { MINUTE_MS, type DayKey, salonDateTime } from './salon-time.js';

export const SLOT_STEP_MINUTES = 30;

export interface BusyWindow {
  staffId: string;
  startsAt: Date;
  endsAt: Date;
}

export interface Stylist {
  id: string;
  chair: number;
  active: boolean;
}

export function isStaffFree(
  busy: readonly BusyWindow[],
  staffId: string,
  startsAt: Date,
  durationMinutes: number,
): boolean {
  const start = startsAt.getTime();
  const end = start + durationMinutes * MINUTE_MS;
  return !busy.some(
    (window) =>
      window.staffId === staffId &&
      start < window.endsAt.getTime() &&
      window.startsAt.getTime() < end,
  );
}

export interface SlotQuery {
  day: DayKey;
  durationMinutes: number;
  /** `null` means any active stylist. */
  staffId: string | null;
  staff: readonly Stylist[];
  busy: readonly BusyWindow[];
  openMinutes: number;
  closeMinutes: number;
  now: Date;
}

/** The lowest-chair active stylist who is free for the whole duration. */
export const freeStylistAt = (
  query: SlotQuery,
  startsAt: Date,
): Stylist | undefined =>
  [...query.staff]
    .sort((a, b) => a.chair - b.chair)
    .find(
      (member) =>
        member.active &&
        (query.staffId === null || member.id === query.staffId) &&
        isStaffFree(query.busy, member.id, startsAt, query.durationMinutes),
    );

/** Every start time whose full duration ends by closing time. Past and full slots are unavailable. */
export function buildSlots(
  query: SlotQuery,
): { startsAt: Date; available: boolean }[] {
  const slots: { startsAt: Date; available: boolean }[] = [];
  if (query.durationMinutes <= 0) return slots;

  for (
    let minute = query.openMinutes;
    minute + query.durationMinutes <= query.closeMinutes;
    minute += SLOT_STEP_MINUTES
  ) {
    const startsAt = salonDateTime(query.day, minute);
    slots.push({
      startsAt,
      available:
        startsAt > query.now && freeStylistAt(query, startsAt) !== undefined,
    });
  }
  return slots;
}
