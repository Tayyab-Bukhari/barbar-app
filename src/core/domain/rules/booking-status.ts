import type { BookingStatus } from '../entities';

const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  upcoming: ['in-progress', 'cancelled', 'no-show'],
  'in-progress': ['done'],
  done: [],
  cancelled: [],
  'no-show': [],
};

export const canTransition = (from: BookingStatus, to: BookingStatus): boolean =>
  TRANSITIONS[from].includes(to);
