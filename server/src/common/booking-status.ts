export type ApiBookingStatus =
  'upcoming' | 'in-progress' | 'done' | 'cancelled' | 'no-show';

const TRANSITIONS: Record<ApiBookingStatus, readonly ApiBookingStatus[]> = {
  upcoming: ['in-progress', 'cancelled', 'no-show'],
  'in-progress': ['done'],
  done: [],
  cancelled: [],
  'no-show': [],
};

export const canTransition = (
  from: ApiBookingStatus,
  to: ApiBookingStatus,
): boolean => TRANSITIONS[from].includes(to);

export const API_STATUSES = Object.keys(TRANSITIONS) as ApiBookingStatus[];
