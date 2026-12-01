import { addDays } from '@/core';
import { repositoriesFor, TODAY } from '@/test/fixtures';

import { getDueReminder } from '../domain/usecases/due-reminder';

async function bilal() {
  const { bills, salon } = await repositoriesFor('bilal');
  return {
    visits: await bills.listForCustomer('c-bilal'),
    services: await salon.listServices(),
  };
}

describe('due reminder', () => {
  it('is due 30 days after a haircut even with a shorter beard interval', async () => {
    const { visits, services } = await bilal();

    expect(getDueReminder(visits, services, TODAY, false)).toMatchObject({
      daysSince: 31,
      dueOn: addDays(TODAY, -1),
    });
    expect(getDueReminder(visits, services, addDays(TODAY, -2), false)).toBeNull();
  });

  it('stays quiet with a booking, no history or no interval', async () => {
    const { visits, services } = await bilal();
    const silent = services.map((s) => ({ ...s, reminderAfterDays: null }));

    expect(getDueReminder(visits, services, TODAY, true)).toBeNull();
    expect(getDueReminder([], services, TODAY, false)).toBeNull();
    expect(getDueReminder(visits, silent, TODAY, false)).toBeNull();
  });
});
