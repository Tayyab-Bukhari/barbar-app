import { type Bill, percentOf, type StaffMember, sum } from '@/core';

/**
 * One line per stylist. Commission uses the rate saved on each bill, so changing a stylist's
 * rate never rewrites past earnings. Inactive stylists appear only if they have work.
 */
export function commissionReport(bills: readonly Bill[], staff: readonly StaffMember[]) {
  const lines = staff
    .map((member) => {
      const mine = bills.filter((b) => b.staffId === member.id);
      return {
        staffId: member.id,
        name: member.name,
        active: member.active,
        percent: member.commissionPercent,
        customers: mine.length,
        work: sum(mine.map((b) => b.total)),
        amount: sum(mine.map((b) => percentOf(b.total, b.commissionPercent))),
      };
    })
    .filter((line) => line.active || line.customers > 0);

  return { lines, total: sum(lines.map((line) => line.amount)) };
}

export const RANGE_DAYS = { day: 1, week: 7, month: 30 } as const;
export type Range = keyof typeof RANGE_DAYS;
