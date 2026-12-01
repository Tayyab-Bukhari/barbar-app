import type { Booking, StaffMember } from '../domain/entities';
import { canTransition } from '../domain/rules/booking-status';
import { buildSlots, freeStaffAt, isStaffFree, type SlotQuery } from '../domain/rules/scheduling';
import { pickServices, serviceNames, totalDuration, totalPrice } from '../domain/rules/services';
import { isEmail, isPersonName, isStrongPassword } from '../domain/rules/validation';
import {
  addDays,
  dayKey,
  daysBetween,
  formatDay,
  formatMinutes,
  formatTime,
  salonDateTime,
} from '../domain/salon-time';

const DAY = '2026-03-10';
const at = (hour: number, minute = 0) => salonDateTime(DAY, hour * 60 + minute);
const raza: StaffMember = { id: 'a', name: 'Raza', chair: 1, commissionPercent: 40, active: true };
const booking = (patch: Partial<Booking> = {}): Booking => ({
  id: 'b',
  customerId: 'c',
  customerName: 'C',
  staffId: 'a',
  serviceIds: [],
  startsAt: at(11),
  durationMinutes: 60,
  startedAt: null,
  source: 'booking',
  status: 'upcoming',
  token: 1,
  ...patch,
});
const query = (patch: Partial<SlotQuery> = {}): SlotQuery => ({
  day: DAY,
  durationMinutes: 60,
  staffId: null,
  staff: [raza],
  bookings: [booking()],
  openMinutes: 10 * 60,
  closeMinutes: 13 * 60,
  now: at(9),
  ...patch,
});
const open = (q: SlotQuery) =>
  buildSlots(q)
    .filter((s) => s.available)
    .map((s) => formatTime(s.startsAt));

describe('slots', () => {
  it('blocks every start that overlaps a booking and allows back-to-back', () => {
    expect(open(query())).toEqual(['10:00 AM', '12:00 PM']);
  });

  it('ends all slots by closing time', () => {
    expect(
      buildSlots(query())
        .map((s) => formatTime(s.startsAt))
        .at(-1),
    ).toBe('12:00 PM');
  });

  it('disables past times', () => {
    expect(open(query({ now: at(10, 15) }))).toEqual(['12:00 PM']);
  });

  it('offers a busy time when another stylist is free', () => {
    const second = { ...raza, id: 'z', chair: 2 };

    expect(freeStaffAt(query({ staff: [raza, second] }), at(11))?.id).toBe('z');
    expect(freeStaffAt(query({ staff: [raza, second], staffId: 'a' }), at(11))).toBeUndefined();
    expect(freeStaffAt(query({ staff: [{ ...raza, active: false }] }), at(10))).toBeUndefined();
  });

  it('ignores finished bookings and uses the real start of running ones', () => {
    expect(isStaffFree([booking({ status: 'done' })], 'a', at(11), 30)).toBe(true);
    const late = booking({ status: 'in-progress', startedAt: at(12) });
    expect(isStaffFree([late], 'a', at(12, 30), 30)).toBe(false);
  });

  it('returns nothing without a duration', () => {
    expect(buildSlots(query({ durationMinutes: 0 }))).toEqual([]);
  });
});

describe('booking status', () => {
  it('only moves forward', () => {
    expect(canTransition('upcoming', 'in-progress')).toBe(true);
    expect(canTransition('in-progress', 'done')).toBe(true);
    expect(canTransition('done', 'upcoming')).toBe(false);
    expect(canTransition('upcoming', 'done')).toBe(false);
  });
});

describe('services and validation', () => {
  const services = [
    { id: 'h', name: 'Haircut', price: 50000, durationMinutes: 30 },
    { id: 'b', name: 'Beard', price: 30000, durationMinutes: 15 },
  ].map((s) => ({ ...s, price: s.price as never, reminderAfterDays: null, active: true }));

  it('totals the chosen services', () => {
    const chosen = pickServices(services, ['b', 'missing', 'h']);

    expect(totalPrice(chosen)).toBe(80000);
    expect(totalDuration(chosen)).toBe(45);
    expect(serviceNames(services, ['h', 'b'])).toBe('Haircut + Beard');
  });

  it('validates input', () => {
    expect(isEmail(' Ali@Salon.PK ')).toBe(true);
    expect(isEmail('ali@salon')).toBe(false);
    expect(isStrongPassword('abcdefg1')).toBe(true);
    expect(isStrongPassword('abcdefgh')).toBe(false);
    expect(isPersonName(' A ')).toBe(false);
  });
});

describe('salon time (UTC+5)', () => {
  it('changes day at Pakistan midnight', () => {
    expect(dayKey(new Date('2026-03-09T18:59:00Z'))).toBe('2026-03-09');
    expect(dayKey(new Date('2026-03-09T19:00:00Z'))).toBe('2026-03-10');
  });

  it('does day arithmetic across months', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(daysBetween('2026-01-31', '2026-03-02')).toBe(30);
    expect(formatDay(DAY)).toBe('Tue, 10 Mar');
  });

  it('formats 12-hour times', () => {
    expect([0, 12 * 60, 18 * 60 + 5].map(formatMinutes)).toEqual([
      '12:00 AM',
      '12:00 PM',
      '6:05 PM',
    ]);
  });
});
