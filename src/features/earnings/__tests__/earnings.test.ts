import { addDays, sum } from '@/core';
import { repositoriesFor, TODAY } from '@/test/fixtures';

import { dailyEarnings, dailyTotals } from '../domain/usecases/earnings';

describe('earnings', () => {
  it('keeps methods, services and total equal', async () => {
    const { bills } = await repositoriesFor('owner');
    const list = await bills.listBetween(addDays(TODAY, -6), TODAY);
    const day = dailyEarnings(list, TODAY);

    expect(day.total).toBe(200000);
    expect(sum(Object.values(day.methods))).toBe(day.total);
    expect(sum(day.byService.map((s) => s.amount))).toBe(day.total);
    expect(day.booked + day.walkIn).toBe(day.customers);
  });

  it('totals seven days ending today', async () => {
    const { bills } = await repositoriesFor('owner');
    const week = dailyTotals(await bills.listBetween(addDays(TODAY, -6), TODAY), TODAY);

    expect(week).toHaveLength(7);
    expect(week.at(-1)).toEqual({ day: TODAY, total: 200000 });
  });
});
