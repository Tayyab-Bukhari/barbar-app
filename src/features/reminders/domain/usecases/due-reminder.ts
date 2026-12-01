import { addDays, type Bill, type DayKey, dayKey, daysBetween, type Service } from '@/core';

export interface Reminder {
  readonly lastVisit: Bill;
  readonly dueOn: DayKey;
  readonly daysSince: number;
}

/**
 * Due when the longest reminder interval among the last visit's services has passed, so a quick
 * beard trim does not nag a haircut customer early. `visits` are newest first.
 * No reminder while a future booking exists.
 */
export function getDueReminder(
  visits: readonly Bill[],
  services: readonly Service[],
  today: DayKey,
  hasUpcomingBooking: boolean,
): Reminder | null {
  const lastVisit = visits[0];
  if (!lastVisit || hasUpcomingBooking) return null;

  const intervals = lastVisit.lines.flatMap((line) => {
    const service = services.find((s) => s.id === line.serviceId && s.active);
    return service?.reminderAfterDays ?? [];
  });
  if (intervals.length === 0) return null;

  const visitDay = dayKey(lastVisit.paidAt);
  const dueOn = addDays(visitDay, Math.max(...intervals));
  return dueOn <= today ? { lastVisit, dueOn, daysSince: daysBetween(visitDay, today) } : null;
}
