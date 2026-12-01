import { NOW, repositoriesFor } from '@/test/fixtures';

import { earliestFreeStaff } from '../domain/usecases/earliest-free-staff';

describe('earliest free stylist', () => {
  it('picks the shortest line', async () => {
    const { bookings, salon } = await repositoriesFor('reception');
    const options = earliestFreeStaff(await salon.listStaff(), await bookings.listQueue(), NOW);

    expect(options[0]).toMatchObject({ member: { name: 'Imran' }, waitMinutes: 0 });
    expect(options.map((o) => o.waitMinutes)).toEqual(
      [...options.map((o) => o.waitMinutes)].sort((a, b) => a - b),
    );
  });
});
