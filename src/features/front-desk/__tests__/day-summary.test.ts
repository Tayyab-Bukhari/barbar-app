import { repositoriesFor, TODAY } from '@/test/fixtures';

import { busyStaffIds, summariseDay } from '../domain/usecases/day-summary';

describe('day summary', () => {
  it('splits bookings and walk-ins and ignores cancellations', async () => {
    const { bookings } = await repositoriesFor('reception');
    const list = await bookings.listByDay(TODAY);

    expect(summariseDay(list)).toEqual({ total: 7, walkIn: 3, booked: 4 });
    expect(summariseDay(list.map((b) => ({ ...b, status: 'cancelled' as const }))).total).toBe(0);
    expect([...busyStaffIds(list)].sort()).toEqual(['st-raza', 'st-sameer']);
  });
});
