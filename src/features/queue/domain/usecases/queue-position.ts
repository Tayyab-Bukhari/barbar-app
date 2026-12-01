import { MINUTE_MS, type QueueEntry } from '@/core';

export interface QueuePosition {
  readonly entry: QueueEntry;
  /** Customers in a chair or waiting before you. */
  readonly ahead: number;
  readonly waitMinutes: number;
}

export function remainingMinutes(entry: QueueEntry, now: Date): number {
  if (!entry.startedAt) return entry.durationMinutes;
  const elapsed = (now.getTime() - entry.startedAt.getTime()) / MINUTE_MS;
  // An overrunning service still needs a little time.
  return Math.max(5, Math.ceil(entry.durationMinutes - elapsed));
}

/**
 * `queue` is in serving order. Each customer has an assigned stylist, so the wait is the work
 * still ahead of you for your stylist.
 */
export function findMyPosition(queue: readonly QueueEntry[], now: Date): QueuePosition | null {
  const index = queue.findIndex((entry) => entry.isMine);
  const entry = queue[index];
  if (!entry) return null;

  const before = queue.slice(0, index);
  const waitMinutes =
    entry.status === 'in-progress'
      ? 0
      : before
          .filter((other) => other.staffId === entry.staffId)
          .reduce((minutes, other) => minutes + remainingMinutes(other, now), 0);

  return { entry, ahead: entry.status === 'in-progress' ? 0 : before.length, waitMinutes };
}
