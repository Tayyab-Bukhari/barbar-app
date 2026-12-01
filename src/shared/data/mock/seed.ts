import {
  addDays,
  type Bill,
  type Booking,
  type BookingStatus,
  type Customer,
  dayKey,
  fromRupees,
  MINUTE_MS,
  type PaymentMethod,
  pickServices,
  type PhoneNumber,
  type Role,
  type Salon,
  salonDateTime,
  type Service,
  type StaffMember,
  totalDuration,
  totalPrice,
} from '@/core';
import { DEMO_PASSWORD } from '@/shared/config/demo';

/** Fictional demo data for the mock backend. */

export interface Account {
  readonly userId: string;
  name: string;
  readonly role: Role;
  readonly email: string | null;
  readonly phone: PhoneNumber | null;
  password: string | null;
  mustChangePassword: boolean;
  active: boolean;
  readonly customerId: string | null;
  readonly staffId: string | null;
}

export interface MockData {
  salon: Salon;
  accounts: Account[];
  services: Service[];
  staff: StaffMember[];
  customers: Customer[];
  bookings: Booking[];
  bills: Bill[];
}

const service = (
  id: string,
  name: string,
  rupees: number,
  durationMinutes: number,
  reminderAfterDays: number | null,
): Service => ({
  id,
  name,
  price: fromRupees(rupees),
  durationMinutes,
  reminderAfterDays,
  active: true,
});

const SERVICES: Service[] = [
  service('haircut', 'Haircut', 500, 30, 30),
  service('beard', 'Beard', 300, 15, 15),
  service('facial', 'Facial', 1500, 45, 45),
  service('colour', 'Hair colour', 2000, 60, 60),
  service('spa', 'Hair spa', 1200, 45, 45),
  service('wash', 'Hair wash', 200, 15, null),
];

const STAFF: StaffMember[] = ['Raza', 'Sameer', 'Imran', 'Sana'].map((name, index) => ({
  id: `st-${name.toLowerCase()}`,
  name,
  chair: index + 1,
  commissionPercent: 40,
  active: true,
}));

const CUSTOMERS: Customer[] = [
  ['c-ahmed', 'Ahmed Khan', '+923001234567', 'Side 2 number, upar se thora kam. Beard: box shape.'],
  ['c-bilal', 'Bilal Shah', '+923111234567', 'Fade cut, side 2 number.'],
  ['c-usman', 'Usman Tariq', '+923211234567', ''],
  ['c-hamza', 'Hamza Ali', '+923331234567', ''],
  ['c-farhan', 'Farhan Aziz', '+923451234567', 'Scissor cut only.'],
  ['c-nida', 'Nida Baig', '+923021234567', 'Colour: Brown 4.0'],
].map(([id = '', name = '', phone = '', note = '']) => ({
  id,
  name,
  phone: phone as PhoneNumber,
  note,
}));

const account = (
  userId: string,
  name: string,
  role: Role,
  extra: Partial<Account> = {},
): Account => ({
  userId,
  name,
  role,
  email: null,
  phone: null,
  password: null,
  mustChangePassword: false,
  active: true,
  customerId: null,
  staffId: null,
  ...extra,
});

function buildAccounts(): Account[] {
  const team = (userId: string, name: string, role: Role, email: string, staffId?: string) =>
    account(userId, name, role, { email, password: DEMO_PASSWORD, staffId: staffId ?? null });

  return [
    team('u-owner', 'Malik Sahab', 'owner', 'owner@aapkasalon.pk'),
    team('u-reception', 'Ali Raza', 'reception', 'reception@aapkasalon.pk'),
    ...STAFF.map((member) =>
      team(
        `u-${member.id}`,
        member.name,
        'staff',
        `${member.name.toLowerCase()}@aapkasalon.pk`,
        member.id,
      ),
    ),
    ...CUSTOMERS.map((customer) =>
      account(`u-${customer.id}`, customer.name, 'customer', {
        phone: customer.phone,
        customerId: customer.id,
      }),
    ),
  ];
}

export function createSeed(now: Date): MockData {
  const today = dayKey(now);
  const dayStart = salonDateTime(today, 0).getTime();
  /** A time relative to now that never leaves today. */
  const around = (minutes: number) =>
    new Date(
      Math.min(
        Math.max(now.getTime() + minutes * MINUTE_MS, dayStart),
        dayStart + 1439 * MINUTE_MS,
      ),
    );

  const booking = (
    token: number,
    customerId: string,
    staffId: string,
    serviceIds: string[],
    offsetMinutes: number,
    status: BookingStatus,
  ): Booking => ({
    id: `b-${token}`,
    customerId,
    customerName: CUSTOMERS.find((c) => c.id === customerId)?.name ?? '',
    staffId,
    serviceIds,
    startsAt: around(offsetMinutes),
    durationMinutes: totalDuration(pickServices(SERVICES, serviceIds)),
    startedAt: status === 'in-progress' ? around(offsetMinutes) : null,
    source: token % 3 === 0 ? 'walk-in' : 'booking',
    status,
    token,
  });

  const bookings = [
    booking(12, 'c-nida', 'st-sana', ['facial'], -150, 'done'),
    booking(13, 'c-farhan', 'st-imran', ['haircut'], -90, 'done'),
    booking(14, 'c-usman', 'st-raza', ['haircut', 'beard', 'wash'], -50, 'done'),
    booking(15, 'c-hamza', 'st-raza', ['haircut'], -10, 'in-progress'),
    booking(16, 'c-farhan', 'st-sameer', ['beard'], -8, 'in-progress'),
    booking(17, 'c-ahmed', 'st-raza', ['haircut', 'beard'], 30, 'upcoming'),
    booking(18, 'c-usman', 'st-sana', ['colour'], 60, 'upcoming'),
  ];

  const bill = (
    id: string,
    daysAgo: number,
    customerId: string,
    staffId: string,
    serviceIds: string[],
    method: PaymentMethod,
    bookingId = `old-${id}`,
  ): Bill => {
    const lines = pickServices(SERVICES, serviceIds);
    return {
      id,
      bookingId,
      customerId,
      customerName: CUSTOMERS.find((c) => c.id === customerId)?.name ?? '',
      staffId,
      source: daysAgo % 2 === 0 ? 'booking' : 'walk-in',
      lines: lines.map((s) => ({ serviceId: s.id, name: s.name, price: s.price })),
      total: totalPrice(lines),
      method,
      transactionId: method === 'cash' ? null : `DEMO-${id}`,
      commissionPercent: 40,
      paidAt: daysAgo === 0 ? around(-60) : salonDateTime(addDays(today, -daysAgo), 18 * 60),
    };
  };

  const bills = [
    bill('1', 0, 'c-nida', 'st-sana', ['facial'], 'jazzcash', 'b-12'),
    bill('2', 0, 'c-farhan', 'st-imran', ['haircut'], 'cash', 'b-13'),
    bill('3', 1, 'c-usman', 'st-raza', ['haircut', 'beard'], 'easypaisa'),
    bill('4', 2, 'c-hamza', 'st-sameer', ['colour'], 'cash'),
    bill('5', 3, 'c-nida', 'st-sana', ['spa', 'facial'], 'jazzcash'),
    bill('6', 4, 'c-farhan', 'st-imran', ['haircut', 'wash'], 'cash'),
    bill('7', 5, 'c-usman', 'st-raza', ['facial'], 'easypaisa'),
    bill('8', 31, 'c-bilal', 'st-raza', ['haircut', 'beard'], 'cash'),
    bill('9', 62, 'c-bilal', 'st-raza', ['haircut'], 'cash'),
    bill('10', 33, 'c-ahmed', 'st-raza', ['haircut', 'beard'], 'jazzcash'),
    bill('11', 64, 'c-ahmed', 'st-raza', ['haircut'], 'cash'),
  ];

  return {
    salon: {
      name: 'Aapka Salon',
      openMinutes: 10 * 60,
      closeMinutes: 22 * 60,
      merchantTitle: 'Aapka Salon (Demo)',
      jazzCashTill: '000000001',
      easypaisaTill: '000000002',
    },
    accounts: buildAccounts(),
    services: [...SERVICES],
    staff: [...STAFF],
    customers: [...CUSTOMERS],
    bookings,
    bills,
  };
}
