import { repositoriesFor, TODAY } from '@/test/fixtures';

import { commissionReport } from '../domain/usecases/commission-report';

describe('commission report', () => {
  it('keeps past commission when the rate changes', async () => {
    const { bills, salon, team } = await repositoriesFor('owner');
    await team.setCommission('st-sana', 50);
    const report = commissionReport(await bills.listBetween(TODAY, TODAY), await salon.listStaff());

    expect(report.lines.find((l) => l.staffId === 'st-sana')).toMatchObject({
      percent: 50,
      amount: 60000,
    });
    expect(report.total).toBe(80000);
  });

  it('hides inactive stylists without work', async () => {
    const { salon } = await repositoriesFor('owner');
    const staff = (await salon.listStaff()).map((s) => ({ ...s, active: false }));

    expect(commissionReport([], staff).lines).toEqual([]);
  });
});
