import {
  addDays,
  type Bill,
  type DayKey,
  dayKey,
  type Paisa,
  type PaymentMethod,
  sum,
} from '@/core';

export function dailyEarnings(bills: readonly Bill[], day: DayKey) {
  const paid = bills.filter((b) => dayKey(b.paidAt) === day);
  const byMethod = (method: PaymentMethod) =>
    sum(paid.filter((b) => b.method === method).map((b) => b.total));
  const services = new Map<string, { name: string; amount: Paisa }>();
  paid.forEach((bill) =>
    bill.lines.forEach((line) => {
      const previous = services.get(line.serviceId)?.amount;
      services.set(line.serviceId, {
        name: line.name,
        amount: sum(previous === undefined ? [line.price] : [previous, line.price]),
      });
    }),
  );

  return {
    total: sum(paid.map((b) => b.total)),
    methods: {
      cash: byMethod('cash'),
      jazzcash: byMethod('jazzcash'),
      easypaisa: byMethod('easypaisa'),
    },
    customers: paid.length,
    booked: paid.filter((b) => b.source === 'booking').length,
    walkIn: paid.filter((b) => b.source === 'walk-in').length,
    byService: [...services]
      .map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => b.amount - a.amount),
  };
}

/** Totals for the `days` days ending on `today`, oldest first. */
export const dailyTotals = (bills: readonly Bill[], today: DayKey, days = 7) =>
  Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - days + 1);
    return { day, total: sum(bills.filter((b) => dayKey(b.paidAt) === day).map((b) => b.total)) };
  });
