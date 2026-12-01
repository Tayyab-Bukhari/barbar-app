import { repositoriesFor } from '@/test/fixtures';

import { favouriteStaffId, visitInterval } from '../domain/usecases/visit-stats';

describe('visit stats', () => {
  it('finds the median interval and favourite stylist', async () => {
    const { bills } = await repositoriesFor('owner');
    const visits = await bills.listForCustomer('c-bilal');

    expect(visitInterval(visits)).toBe(31);
    expect(
      visitInterval([...visits, { ...visits[1]!, paidAt: new Date('2025-01-01') }]),
    ).toBeGreaterThan(31);
    expect(favouriteStaffId(visits)).toBe('st-raza');
  });

  it('needs two visits for an interval', () => {
    expect(visitInterval([])).toBeNull();
    expect(favouriteStaffId([])).toBeNull();
  });
});
