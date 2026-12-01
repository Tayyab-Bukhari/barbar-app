/** All salon days and clock times are Pakistan Standard Time (UTC+5, no daylight saving). */
const OFFSET_MS = 5 * 60 * 60 * 1000;
export const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Calendar day in the salon time zone, formatted YYYY-MM-DD. */
export type DayKey = string;

const shifted = (date: Date) => new Date(date.getTime() + OFFSET_MS);

export const dayKey = (date: Date): DayKey => shifted(date).toISOString().slice(0, 10);

export function salonDateTime(day: DayKey, minutesFromMidnight: number): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - OFFSET_MS + minutesFromMidnight * MINUTE_MS);
}

export const addDays = (day: DayKey, days: number): DayKey =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export const daysBetween = (from: DayKey, to: DayKey): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

export function dayParts(day: DayKey) {
  const date = new Date(`${day}T00:00:00Z`);
  return {
    dayOfMonth: date.getUTCDate(),
    month: MONTHS[date.getUTCMonth()] ?? '',
    weekday: WEEKDAYS[date.getUTCDay()] ?? '',
  };
}

export const formatDay = (day: DayKey): string => {
  const { weekday, dayOfMonth, month } = dayParts(day);
  return `${weekday}, ${dayOfMonth} ${month}`;
};

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = String(minutes % 60).padStart(2, '0');
  return `${hours % 12 || 12}:${mins} ${hours < 12 ? 'AM' : 'PM'}`;
}

export const formatTime = (date: Date): string => {
  const local = shifted(date);
  return formatMinutes(local.getUTCHours() * 60 + local.getUTCMinutes());
};
