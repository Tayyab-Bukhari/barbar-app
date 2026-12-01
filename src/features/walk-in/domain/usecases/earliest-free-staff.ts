import type { QueueEntry, StaffMember } from '@/core';
import { MINUTE_MS } from '@/core';

export interface Availability {
  readonly member: StaffMember;
  readonly waitMinutes: number;
}

/** The active stylist with the least work left in their line; ties go to the lowest chair. */
export function earliestFreeStaff(
  staff: readonly StaffMember[],
  queue: readonly QueueEntry[],
  now: Date,
): Availability[] {
  return staff
    .filter((member) => member.active)
    .map((member) => ({
      member,
      waitMinutes: queue
        .filter((entry) => entry.staffId === member.id)
        .reduce((minutes, entry) => {
          const elapsed = entry.startedAt
            ? (now.getTime() - entry.startedAt.getTime()) / MINUTE_MS
            : 0;
          return minutes + Math.max(0, Math.ceil(entry.durationMinutes - elapsed));
        }, 0),
    }))
    .sort((a, b) => a.waitMinutes - b.waitMinutes || a.member.chair - b.member.chair);
}
