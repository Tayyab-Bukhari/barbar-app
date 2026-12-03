import {
  type Bill,
  type BillRepository,
  type Booking,
  type BookingRepository,
  buildSlots,
  canTransition,
  type Customer,
  type CustomerRepository,
  dayKey,
  freeStaffAt,
  isPersonName,
  MINUTE_MS,
  ok,
  pickServices,
  type SlotQuery,
  totalDuration,
  totalPrice,
} from '@/core';

import {
  allowed,
  conflict,
  currentAccount,
  denied,
  invalid,
  type MockContext,
  missing,
  requireRole,
} from './context';

const shortName = (name: string) => {
  const [first = '', last] = name.split(' ');
  return last ? `${first} ${last[0]}.` : first;
};

export function createBookingRepository(ctx: MockContext): BookingRepository {
  const nextToken = (day: string) =>
    1 +
    Math.max(0, ...ctx.data.bookings.filter((b) => dayKey(b.startsAt) === day).map((b) => b.token));

  const activeServices = (ids: readonly string[]) =>
    pickServices(
      ctx.data.services.filter((s) => s.active),
      ids,
    );

  const slotQuery = (day: string, ids: readonly string[], staffId: string | null): SlotQuery => ({
    day,
    staffId,
    durationMinutes: totalDuration(activeServices(ids)),
    staff: ctx.data.staff,
    bookings: ctx.data.bookings,
    openMinutes: ctx.data.salon.openMinutes,
    closeMinutes: ctx.data.salon.closeMinutes,
    now: ctx.now(),
  });

  const add = (booking: Omit<Booking, 'id' | 'token' | 'startedAt' | 'status'>) => {
    const created: Booking = {
      ...booking,
      id: ctx.nextId('b'),
      token: nextToken(dayKey(booking.startsAt)),
      status: 'upcoming',
      startedAt: null,
    };
    ctx.data.bookings.push(created);
    ctx.emit();
    return ok(created);
  };

  return {
    async listByDay(day) {
      const account = requireRole(ctx, 'customer', 'reception', 'staff', 'owner');
      return ctx.data.bookings
        .filter((b) => dayKey(b.startsAt) === day)
        .filter((b) => account.role !== 'customer' || b.customerId === account.customerId)
        .filter((b) => account.role !== 'staff' || b.staffId === account.staffId)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    },

    async listSlots(day, serviceIds, staffId) {
      requireRole(ctx, 'customer', 'reception', 'owner');
      return buildSlots(slotQuery(day, serviceIds, staffId));
    },

    async listQueue() {
      const account = requireRole(ctx, 'customer', 'reception', 'staff', 'owner');
      const today = dayKey(ctx.now());
      return ctx.data.bookings
        .filter((b) => dayKey(b.startsAt) === today)
        .flatMap((b) =>
          b.status === 'in-progress' || b.status === 'upcoming' ? [{ ...b, status: b.status }] : [],
        )
        .sort(
          (a, b) =>
            Number(a.status === 'upcoming') - Number(b.status === 'upcoming') ||
            a.startsAt.getTime() - b.startsAt.getTime(),
        )
        .map((b) => {
          const isMine = b.customerId === account.customerId;
          return {
            token: b.token,
            isMine,
            displayName: shortName(b.customerName),
            staffId: b.staffId,
            serviceIds: b.serviceIds,
            status: b.status,
            durationMinutes: b.durationMinutes,
            startedAt: b.startedAt,
          };
        });
    },

    async create({ serviceIds, staffId, startsAt }) {
      const account = allowed(ctx, 'customer');
      if (!account?.customerId) return denied();
      const services = activeServices(serviceIds);
      if (services.length === 0 || services.length !== serviceIds.length) {
        return invalid('Choose available services');
      }
      const query = slotQuery(dayKey(startsAt), serviceIds, staffId);
      const isSlot = buildSlots(query).some(
        (s) => s.available && s.startsAt.getTime() === startsAt.getTime(),
      );
      const member = isSlot ? freeStaffAt(query, startsAt) : undefined;
      if (!member) return conflict('Slot is no longer available');

      return add({
        customerId: account.customerId,
        customerName: account.name,
        staffId: member.id,
        serviceIds: [...serviceIds],
        startsAt,
        durationMinutes: query.durationMinutes,
        source: 'booking',
      });
    },

    async addWalkIn({ phone, name, serviceIds, staffId }) {
      if (!allowed(ctx, 'reception', 'owner')) return denied();
      const services = activeServices(serviceIds);
      if (services.length === 0) return invalid('Choose a service');
      if (!ctx.data.staff.some((s) => s.id === staffId && s.active)) {
        return missing('Stylist not available');
      }
      let customer = ctx.data.customers.find((c) => c.phone === phone);
      if (customer) {
        const today = dayKey(ctx.now());
        const queued = ctx.data.bookings.some(
          (b) =>
            b.customerId === customer?.id &&
            dayKey(b.startsAt) === today &&
            (b.status === 'upcoming' || b.status === 'in-progress'),
        );
        if (queued) return conflict('Customer is already in the queue');
      } else {
        if (!isPersonName(name)) return invalid('Enter the customer name');
        customer = { id: ctx.nextId('c'), name: name.trim(), phone, note: '' };
        ctx.data.customers.push(customer);
      }
      // The walk-in starts after the stylist's current line.
      const now = ctx.now().getTime();
      const freeAt = ctx.data.bookings
        .filter((b) => b.staffId === staffId && b.status === 'in-progress')
        .reduce(
          (latest, b) =>
            Math.max(latest, (b.startedAt ?? b.startsAt).getTime() + b.durationMinutes * MINUTE_MS),
          now,
        );
      const startsAt =
        dayKey(new Date(freeAt)) === dayKey(ctx.now()) ? new Date(freeAt) : ctx.now();

      return add({
        customerId: customer.id,
        customerName: customer.name,
        staffId,
        serviceIds: services.map((s) => s.id),
        startsAt,
        durationMinutes: totalDuration(services),
        source: 'walk-in',
      });
    },

    async setStatus(bookingId, status) {
      const account = allowed(ctx, 'reception', 'staff', 'owner');
      if (!account) return denied();
      const index = ctx.data.bookings.findIndex((b) => b.id === bookingId);
      const booking = ctx.data.bookings[index];
      if (!booking) return missing('Booking not found');
      if (account.role === 'staff' && booking.staffId !== account.staffId) return denied();
      if (!canTransition(booking.status, status)) return conflict('Status already changed');
      const chairBusy = ctx.data.bookings.some(
        (b) => b.staffId === booking.staffId && b.status === 'in-progress',
      );
      if (status === 'in-progress' && chairBusy) return conflict('Stylist is busy');

      const updated: Booking = {
        ...booking,
        status,
        startedAt: status === 'in-progress' ? ctx.now() : booking.startedAt,
      };
      ctx.data.bookings[index] = updated;
      ctx.emit();
      return ok(updated);
    },
  };
}

export function createCustomerRepository(ctx: MockContext): CustomerRepository {
  /** Staff may open only customers booked with them or served by them. */
  const visibleTo = (staffId: string | null, customer: Customer) =>
    ctx.data.bookings.some((b) => b.staffId === staffId && b.customerId === customer.id) ||
    ctx.data.bills.some((b) => b.staffId === staffId && b.customerId === customer.id);

  const visible = () => {
    const account = requireRole(ctx, 'reception', 'staff', 'owner');
    return account.role === 'staff'
      ? ctx.data.customers.filter((c) => visibleTo(account.staffId, c))
      : ctx.data.customers;
  };

  return {
    async list() {
      return [...visible()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async get(customerId) {
      const account = currentAccount(ctx);
      if (account?.role === 'customer') {
        if (account.customerId !== customerId) return null;
        return ctx.data.customers.find((c) => c.id === customerId) ?? null;
      }
      return visible().find((c) => c.id === customerId) ?? null;
    },

    async findByPhone(phone) {
      requireRole(ctx, 'reception', 'owner');
      return ctx.data.customers.find((c) => c.phone === phone) ?? null;
    },

    async saveNote(customerId, note) {
      const account = allowed(ctx, 'staff', 'owner');
      if (!account) return denied();
      const index = ctx.data.customers.findIndex((c) => c.id === customerId);
      const customer = ctx.data.customers[index];
      if (!customer) return missing('Customer not found');
      if (account.role === 'staff' && !visibleTo(account.staffId, customer)) return denied();
      ctx.data.customers[index] = { ...customer, note: note.trim() };
      ctx.emit();
      return ok(undefined);
    },
  };
}

export function createBillRepository(ctx: MockContext): BillRepository {
  return {
    async listBetween(from, to) {
      const account = requireRole(ctx, 'reception', 'staff', 'owner');
      return ctx.data.bills
        .filter((b) => dayKey(b.paidAt) >= from && dayKey(b.paidAt) <= to)
        .filter((b) => account.role !== 'staff' || b.staffId === account.staffId);
    },

    async listForCustomer(customerId) {
      const account = requireRole(ctx, 'customer', 'reception', 'staff', 'owner');
      if (account.role === 'customer' && account.customerId !== customerId) return [];
      return ctx.data.bills
        .filter((b) => b.customerId === customerId)
        .sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());
    },

    async recordPayment({ bookingId, extraServiceIds, method, transactionId }) {
      if (!allowed(ctx, 'reception', 'owner')) return denied();
      const booking = ctx.data.bookings.find((b) => b.id === bookingId);
      if (!booking) return missing('Booking not found');
      if (booking.status !== 'done') return conflict('Service is not finished');
      if (ctx.data.bills.some((b) => b.bookingId === bookingId)) return conflict('Already paid');

      const reference = method === 'cash' ? null : (transactionId ?? '').trim().toUpperCase();
      if (reference !== null) {
        if (reference.length < 6) return invalid('Enter the wallet transaction ID');
        if (ctx.data.bills.some((b) => b.method === method && b.transactionId === reference)) {
          return conflict('This transaction ID was already used');
        }
      }
      const services = pickServices(ctx.data.services, [...booking.serviceIds, ...extraServiceIds]);
      const stylist = ctx.data.staff.find((s) => s.id === booking.staffId);
      const bill: Bill = {
        id: ctx.nextId('bill'),
        bookingId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        staffId: booking.staffId,
        source: booking.source,
        lines: services.map((s) => ({ serviceId: s.id, name: s.name, price: s.price })),
        total: totalPrice(services),
        method,
        transactionId: reference,
        commissionPercent: stylist?.commissionPercent ?? 0,
        paidAt: ctx.now(),
      };
      ctx.data.bills.push(bill);
      ctx.emit();
      return ok(bill);
    },
  };
}
