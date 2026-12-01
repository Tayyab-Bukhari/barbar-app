import { type Bill, dayKey, daysBetween } from '@/core';

/** Median days between visits. Needs at least two visits. */
export function visitInterval(visits: readonly Bill[]): number | null {
  const days = visits.map((v) => dayKey(v.paidAt)).sort();
  const gaps = days.slice(1).map((day, i) => daysBetween(days[i]!, day));
  if (gaps.length === 0) return null;
  gaps.sort((a, b) => a - b);
  const middle = Math.floor(gaps.length / 2);
  return gaps.length % 2 ? gaps[middle]! : Math.round((gaps[middle - 1]! + gaps[middle]!) / 2);
}

/** The stylist with most visits; ties go to the most recent. `visits` are newest first. */
export function favouriteStaffId(visits: readonly Bill[]): string | null {
  const counts = new Map<string, number>();
  visits.forEach((v) => counts.set(v.staffId, (counts.get(v.staffId) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
