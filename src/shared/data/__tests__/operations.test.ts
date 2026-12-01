import { addDays } from '@/core';
import { phone, repositoriesFor, signIn, TODAY } from '@/test/fixtures';

const TOMORROW = addDays(TODAY, 1);

describe('customer booking', () => {
  it('books a free slot once and refuses a double booking', async () => {
    const { bookings } = await repositoriesFor('bilal');
    const slot = (await bookings.listSlots(TOMORROW, ['haircut'], 'st-raza')).find(
      (s) => s.available,
    )!;
    const request = { serviceIds: ['haircut'], staffId: 'st-raza', startsAt: slot.startsAt };

    const first = await bookings.create(request);
    const second = await bookings.create(request);

    expect(first.ok && first.value.token).toBe(1);
    expect(!second.ok && second.error.code).toBe('conflict');
    expect(await bookings.listByDay(TOMORROW)).toHaveLength(1);
  });

  it('rejects unknown services and non-customers', async () => {
    const repositories = await repositoriesFor('bilal');
    const request = { serviceIds: ['nope'], staffId: null, startsAt: new Date() };

    expect((await repositories.bookings.create(request)).ok).toBe(false);
    await signIn(repositories, 'reception');
    expect((await repositories.bookings.create(request)).ok).toBe(false);
  });

  it('shows other customers only by short name', async () => {
    const { bookings, customers, bills } = await repositoriesFor('ahmed');
    const queue = await bookings.listQueue();

    expect(queue.filter((q) => q.isMine)).toHaveLength(1);
    expect(queue.map((q) => q.displayName)).toContain('Hamza A.');
    expect(JSON.stringify(queue)).not.toContain('+92');
    expect(await customers.get('c-bilal')).toBeNull();
    expect(await bills.listForCustomer('c-bilal')).toEqual([]);
    await expect(customers.list()).rejects.toMatchObject({ code: 'unauthorized' });
  });
});

describe('walk-in', () => {
  const walkIn = {
    phone: phone('03005550000'),
    name: 'Rehan',
    serviceIds: ['beard'],
    staffId: 'st-imran',
  };

  it('creates the customer and the next token, once', async () => {
    const { bookings, customers } = await repositoriesFor('reception');

    const first = await bookings.addWalkIn(walkIn);
    const again = await bookings.addWalkIn(walkIn);

    expect(first.ok && first.value.token).toBe(19);
    expect(again.ok).toBe(false);
    expect((await customers.findByPhone(walkIn.phone))?.name).toBe('Rehan');
  });

  it('validates name, service and stylist', async () => {
    const { bookings } = await repositoriesFor('reception');

    for (const patch of [{ name: '' }, { serviceIds: [] }, { staffId: 'none' }]) {
      expect((await bookings.addWalkIn({ ...walkIn, ...patch })).ok).toBe(false);
    }
  });
});

describe('status and access', () => {
  it('lets staff move only their own bookings, one in the chair at a time', async () => {
    const { bookings } = await repositoriesFor('raza');
    const mine = await bookings.listByDay(TODAY);

    expect(mine.every((b) => b.staffId === 'st-raza')).toBe(true);
    expect((await bookings.setStatus('b-17', 'in-progress')).ok).toBe(false);
    expect((await bookings.setStatus('b-16', 'done')).ok).toBe(false);
    expect((await bookings.setStatus('b-15', 'done')).ok).toBe(true);
    expect((await bookings.setStatus('b-17', 'in-progress')).ok).toBe(true);
    expect((await bookings.setStatus('none', 'done')).ok).toBe(false);
  });

  it('limits staff to their own customers and bills', async () => {
    const { customers, bills } = await repositoriesFor('raza');

    expect((await customers.list()).map((c) => c.id)).not.toContain('c-nida');
    expect((await customers.saveNote('c-nida', 'x')).ok).toBe(false);
    expect((await customers.saveNote('c-ahmed', ' Short ')).ok).toBe(true);
    expect((await customers.get('c-ahmed'))?.note).toBe('Short');
    expect((await bills.listBetween(TODAY, TODAY)).every((b) => b.staffId === 'st-raza')).toBe(
      true,
    );
  });
});

describe('payments', () => {
  const payment = {
    bookingId: 'b-14',
    extraServiceIds: [],
    method: 'jazzcash' as const,
    transactionId: 'tx123456',
  };

  it('needs a transaction ID for wallets and charges once', async () => {
    const { bills } = await repositoriesFor('reception');

    expect((await bills.recordPayment({ ...payment, transactionId: ' ' })).ok).toBe(false);
    const paid = await bills.recordPayment(payment);
    const twice = await bills.recordPayment(payment);

    expect(paid.ok && paid.value).toMatchObject({ total: 100000, transactionId: 'TX123456' });
    expect(!twice.ok && twice.error.code).toBe('conflict');
  });

  it('refuses a reused transaction ID', async () => {
    const { bills, bookings } = await repositoriesFor('reception');
    await bills.recordPayment(payment);
    await bookings.setStatus('b-15', 'done');

    const reused = await bills.recordPayment({ ...payment, bookingId: 'b-15' });
    expect(!reused.ok && reused.error.code).toBe('conflict');
  });

  it('stores no reference for cash and refuses unfinished work', async () => {
    const { bills } = await repositoriesFor('reception');
    const cash = await bills.recordPayment({ ...payment, method: 'cash' });

    expect(cash.ok && cash.value.transactionId).toBeNull();
    expect((await bills.recordPayment({ ...payment, bookingId: 'b-17' })).ok).toBe(false);
    expect((await bills.recordPayment({ ...payment, bookingId: 'none' })).ok).toBe(false);
  });

  it('is closed to customers and staff', async () => {
    for (const who of ['ahmed', 'raza'] as const) {
      const { bills } = await repositoriesFor(who);
      expect((await bills.recordPayment(payment)).ok).toBe(false);
    }
  });
});
