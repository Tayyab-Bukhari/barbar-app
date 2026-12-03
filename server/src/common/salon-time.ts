/** All salon days and clock times are Pakistan Standard Time (UTC+5, no daylight saving). */
const OFFSET_MS = 5 * 60 * 60 * 1000;
export const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** Calendar day in the salon time zone, formatted YYYY-MM-DD. */
export type DayKey = string;

export const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const dayKey = (date: Date): DayKey =>
  new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export const salonDateTime = (day: DayKey, minutesFromMidnight: number): Date =>
  new Date(
    Date.parse(`${day}T00:00:00Z`) -
      OFFSET_MS +
      minutesFromMidnight * MINUTE_MS,
  );

export const addDays = (day: DayKey, days: number): DayKey =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

export const daysBetween = (from: DayKey, to: DayKey): number =>
  Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  );

/** Value for a Postgres `date` column. */
export const dayToDate = (day: DayKey): Date => new Date(`${day}T00:00:00Z`);

/** True for real calendar days such as 2026-12-02, false for 2026-13-45. */
export function isValidDay(day: string): boolean {
  if (!DAY_KEY_PATTERN.test(day)) return false;
  const parsed = new Date(`${day}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day
  );
}
