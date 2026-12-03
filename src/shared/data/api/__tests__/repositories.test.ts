import { addDays, paisa, parsePakistaniMobile } from '@/core';

import { createApiRepositories } from '..';
import { authReply, type Call, fakeServer, memoryTokens, SESSION } from '@/test/fake-server';

const BASE = 'http://api.test/api/v1';
const phone = parsePakistaniMobile('03001234567')!;

const booking = {
  id: 'b1',
  customerId: 'c1',
  customerName: 'Ahmed Khan',
  staffId: 's1',
  serviceIds: ['sv1'],
  startsAt: '2026-12-03T05:00:00.000Z',
  durationMinutes: 30,
  startedAt: null,
  source: 'booking',
  status: 'upcoming',
  token: 4,
};

const bill = {
  id: 'bl1',
  bookingId: 'b1',
  customerId: 'c1',
  customerName: 'Ahmed Khan',
  staffId: 's1',
  source: 'walk-in',
  lines: [{ serviceId: 'sv1', name: 'Haircut', price: 50_000 }],
  total: 50_000,
  method: 'jazzcash',
  transactionId: 'TX123456',
  commissionPercent: 40,
  paidAt: '2026-12-03T06:00:00.000Z',
};

const customer = { id: 'c1', name: 'Ahmed Khan', phone: '+923001234567', note: 'Fade' };

function setup(routes: Parameters<typeof fakeServer>[0]) {
  const server = fakeServer({ 'POST /auth/refresh': authReply(), ...routes });
  const storage = memoryTokens('refresh-0');
  const repositories = createApiRepositories({
    baseUrl: BASE,
    storage,
    fetchImpl: server.fetchImpl,
  });
  const notified = jest.fn();
  repositories.subscribe(notified);
  const last = (): Call => server.calls.at(-1)!;
  return { ...server, ...repositories, repositories, storage, notified, last };
}

describe('auth', () => {
  it('has no session without credentials, and does not call the server', async () => {
    const server = fakeServer({});
    const repositories = createApiRepositories({
      baseUrl: BASE,
      storage: memoryTokens(null),
      fetchImpl: server.fetchImpl,
    });

    await expect(repositories.auth.currentSession()).resolves.toBeNull();
    expect(server.calls).toEqual([]);
  });

  it('reads the current session, and treats an unauthorized answer as signed out', async () => {
    const ok = setup({ 'GET /auth/me': { json: SESSION } });
    await expect(ok.auth.currentSession()).resolves.toEqual(SESSION);

    const revoked = setup({ 'POST /auth/refresh': { status: 401 } });
    await expect(revoked.auth.currentSession()).resolves.toBeNull();

    const offline = setup({ 'GET /auth/me': new Error('down') });
    await expect(offline.auth.currentSession()).rejects.toMatchObject({ code: 'network' });
  });

  it('signs a team member in, keeps the tokens and tells screens', async () => {
    const t = setup({
      'POST /auth/team/login': authReply('a2', 'r2', { ...SESSION, name: 'Hina' }),
    });

    const result = await t.auth.signInTeam('hina@test.pk', 'secret');

    expect(result).toMatchObject({ ok: true, value: { name: 'Hina' } });
    expect(t.last().body).toEqual({ email: 'hina@test.pk', password: 'secret' });
    expect(t.storage.value()).toBe('r2');
    expect(t.notified).toHaveBeenCalledTimes(1);
  });

  it('returns wrong credentials as an error value, not an exception', async () => {
    const t = setup({
      'POST /auth/team/login': { status: 401, json: { message: 'Wrong email or password' } },
    });

    await expect(t.auth.signInTeam('a@b.co', 'x')).resolves.toMatchObject({
      ok: false,
      error: { code: 'unauthorized' },
    });
    expect(t.notified).not.toHaveBeenCalled();
  });

  it('runs the customer flow: sign up, code, verify', async () => {
    const t = setup({
      'POST /auth/customer/signup': { json: { sent: true } },
      'POST /auth/customer/otp': { json: { sent: true } },
      'POST /auth/customer/verify': authReply('a', 'r', {
        ...SESSION,
        role: 'customer',
        customerId: 'c1',
      }),
    });

    await expect(t.auth.signUpCustomer({ name: 'Ahmed Khan', phone })).resolves.toMatchObject({
      ok: true,
    });
    expect(t.last().body).toEqual({ name: 'Ahmed Khan', phone });
    await expect(t.auth.requestOtp(phone)).resolves.toMatchObject({ ok: true });
    const verified = await t.auth.verifyOtp(phone, '123456');
    expect(verified).toMatchObject({ ok: true, value: { role: 'customer', customerId: 'c1' } });
    expect(t.last().body).toEqual({ phone, code: '123456' });
  });

  it('changes the password and keeps the new tokens', async () => {
    const t = setup({
      'POST /auth/password': authReply('a3', 'r3', { ...SESSION, mustChangePassword: false }),
    });

    await expect(t.auth.changePassword('Better-Pass-9')).resolves.toMatchObject({ ok: true });
    expect(t.last().body).toEqual({ newPassword: 'Better-Pass-9' });
    expect(t.storage.value()).toBe('r3');
  });

  it('signs out on the device even when the server cannot be reached', async () => {
    const t = setup({ 'POST /auth/logout': new Error('down') });

    await t.auth.signOut();

    expect(t.storage.value()).toBeNull();
    expect(t.notified).toHaveBeenCalled();
    await expect(t.auth.currentSession()).resolves.toBeNull();
  });
});

describe('team, salon and services', () => {
  it('maps every call to its address', async () => {
    const t = setup({
      'GET /team': {
        json: [
          {
            userId: 'u1',
            name: 'Hina',
            email: 'h@t.pk',
            role: 'reception',
            active: true,
            invitePending: true,
            staffId: null,
          },
        ],
      },
      'POST /team': { status: 201, json: { temporaryPassword: 'Temp-1234' } },
      'PATCH /team/u1': { json: { ok: true } },
      'POST /team/u1/reset-password': { json: { temporaryPassword: 'Temp-5678' } },
      'PUT /team/staff/s1/commission': { json: { ok: true } },
      'GET /salon': {
        json: {
          name: 'S',
          openMinutes: 600,
          closeMinutes: 1320,
          merchantTitle: 'M',
          jazzCashTill: '1',
          easypaisaTill: '2',
        },
      },
      'PUT /salon': { json: { ok: true } },
      'GET /services': {
        json: [
          {
            id: 'sv1',
            name: 'Haircut',
            price: 50_000,
            durationMinutes: 30,
            reminderAfterDays: null,
            active: true,
          },
        ],
      },
      'POST /services': { status: 201, json: {} },
      'PUT /services/sv1': { json: { ok: true } },
      'GET /staff': {
        json: [{ id: 's1', name: 'Raza', chair: 1, commissionPercent: 40, active: true }],
      },
    });
    const invite = {
      name: 'Hina',
      email: 'h@t.pk',
      role: 'reception' as const,
      chair: 0,
      commissionPercent: 0,
    };

    expect(await t.team.list()).toHaveLength(1);
    expect(await t.team.invite(invite)).toMatchObject({
      ok: true,
      value: { temporaryPassword: 'Temp-1234' },
    });
    expect(t.last().body).toEqual(invite);
    await t.team.setActive('u1', false);
    expect(t.last().body).toEqual({ active: false });
    expect(await t.team.resetPassword('u1')).toMatchObject({
      ok: true,
      value: { temporaryPassword: 'Temp-5678' },
    });
    await t.team.setCommission('s1', 45);
    expect(t.last().body).toEqual({ percent: 45 });

    expect((await t.salon.getSalon()).jazzCashTill).toBe('1');
    const salon = {
      name: 'S2',
      openMinutes: 600,
      closeMinutes: 1200,
      merchantTitle: 'M',
      jazzCashTill: '1',
      easypaisaTill: '2',
    };
    await t.salon.saveSalon(salon);
    expect(t.last()).toMatchObject({ method: 'PUT', path: '/salon', body: salon });
    expect((await t.salon.listServices())[0]!.price).toBe(paisa(50_000));
    expect((await t.salon.listStaff())[0]).toMatchObject({ name: 'Raza', chair: 1 });

    const service = {
      name: 'Haircut',
      price: paisa(55_000),
      durationMinutes: 30,
      reminderAfterDays: 30,
      active: true,
    };
    await t.salon.saveService({ ...service, id: null });
    expect(t.last()).toMatchObject({
      method: 'POST',
      path: '/services',
      body: { ...service, price: 55_000 },
    });
    await t.salon.saveService({ ...service, id: 'sv1' });
    expect(t.last()).toMatchObject({ method: 'PUT', path: '/services/sv1' });
    expect(t.notified).toHaveBeenCalled();
  });

  it('returns server refusals as error values', async () => {
    const t = setup({
      'POST /team': { status: 409, json: { message: 'This email is already used' } },
    });

    const result = await t.team.invite({
      name: 'X Y',
      email: 'x@y.pk',
      role: 'staff',
      chair: 1,
      commissionPercent: 40,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'conflict', message: 'This email is already used' },
    });
    expect(t.notified).not.toHaveBeenCalled();
  });
});

describe('bookings', () => {
  it('maps every call and converts dates', async () => {
    const t = setup({
      'GET /bookings': { json: [booking] },
      'GET /bookings/slots': { json: [{ startsAt: '2026-12-03T05:00:00.000Z', available: true }] },
      'GET /queue': {
        json: [
          {
            token: 4,
            displayName: 'Ahmed K.',
            isMine: true,
            staffId: 's1',
            serviceIds: ['sv1'],
            status: 'in-progress',
            durationMinutes: 30,
            startedAt: '2026-12-03T05:00:00.000Z',
          },
        ],
      },
      'POST /bookings': { status: 201, json: booking },
      'POST /bookings/walk-in': { status: 201, json: { ...booking, source: 'walk-in' } },
      'PATCH /bookings/b1/status': {
        json: { ...booking, status: 'in-progress', startedAt: '2026-12-03T05:00:00.000Z' },
      },
    });

    const [first] = await t.bookings.listByDay('2026-12-03');
    expect(t.last().query).toEqual({ day: '2026-12-03' });
    expect(first!.startsAt).toEqual(new Date('2026-12-03T05:00:00.000Z'));

    const slots = await t.bookings.listSlots('2026-12-03', ['sv1', 'sv2'], 's1');
    expect(t.last().query).toEqual({ day: '2026-12-03', serviceIds: 'sv1,sv2', staffId: 's1' });
    expect(slots[0]!.startsAt).toBeInstanceOf(Date);
    await t.bookings.listSlots('2026-12-03', ['sv1'], null);
    expect(t.last().query.staffId).toBeUndefined();

    const [entry] = await t.bookings.listQueue();
    expect(entry).toMatchObject({ isMine: true, startedAt: new Date('2026-12-03T05:00:00.000Z') });

    const startsAt = new Date('2026-12-03T05:00:00.000Z');
    expect(await t.bookings.create({ serviceIds: ['sv1'], staffId: null, startsAt })).toMatchObject(
      { ok: true },
    );
    expect(t.last().body).toEqual({
      serviceIds: ['sv1'],
      staffId: null,
      startsAt: startsAt.toISOString(),
    });

    const walkIn = { phone, name: 'Rehan', serviceIds: ['sv1'], staffId: 's1' };
    expect(await t.bookings.addWalkIn(walkIn)).toMatchObject({
      ok: true,
      value: { source: 'walk-in' },
    });
    expect(t.last().body).toEqual(walkIn);
    expect(await t.bookings.setStatus('b1', 'in-progress')).toMatchObject({
      ok: true,
      value: { status: 'in-progress' },
    });
    expect(t.last().body).toEqual({ status: 'in-progress' });
  });

  it('asks nothing when no service is chosen, and reports a taken slot as a conflict', async () => {
    const t = setup({
      'POST /bookings': { status: 409, json: { message: 'Slot is no longer available' } },
    });

    expect(await t.bookings.listSlots('2026-12-03', [], null)).toEqual([]);
    expect(t.calls.some((c) => c.path === '/bookings/slots')).toBe(false);
    const result = await t.bookings.create({
      serviceIds: ['sv1'],
      staffId: null,
      startsAt: new Date(),
    });
    expect(result).toMatchObject({ ok: false, error: { code: 'conflict' } });
  });
});

describe('customers and bills', () => {
  it('maps every call', async () => {
    const t = setup({
      'GET /customers': { json: [customer] },
      'GET /customers/c1': { json: customer },
      'GET /customers/by-phone': { json: customer },
      'PUT /customers/c1/note': { json: { ok: true } },
      'GET /bills': { json: [bill] },
      'GET /customers/c1/bills': { json: [bill] },
      'POST /bills': { status: 201, json: bill },
    });

    expect(await t.customers.list()).toEqual([customer]);
    expect(await t.customers.get('c1')).toEqual(customer);
    expect(await t.customers.findByPhone(phone)).toEqual(customer);
    expect(t.last().query).toEqual({ phone: '+923001234567' });
    await t.customers.saveNote('c1', 'New note');
    expect(t.last().body).toEqual({ note: 'New note' });

    const [paid] = await t.bills.listBetween('2026-12-01', addDays('2026-12-01', 2));
    expect(t.last().query).toEqual({ from: '2026-12-01', to: '2026-12-03' });
    expect(paid).toMatchObject({
      total: paisa(50_000),
      paidAt: new Date('2026-12-03T06:00:00.000Z'),
    });
    expect(await t.bills.listForCustomer('c1')).toHaveLength(1);

    const payment = {
      bookingId: 'b1',
      extraServiceIds: [],
      method: 'jazzcash' as const,
      transactionId: 'TX123456',
    };
    expect(await t.bills.recordPayment(payment)).toMatchObject({
      ok: true,
      value: { method: 'jazzcash' },
    });
    expect(t.last().body).toEqual(payment);
  });

  it('treats a missing customer as "not found", not as a failure', async () => {
    const t = setup({
      'GET /customers/c9': { status: 404, json: { message: 'Customer not found' } },
      'GET /customers/by-phone': { status: 404, json: { message: 'Customer not found' } },
      'GET /customers': { status: 403, json: { message: 'Forbidden' } },
    });

    await expect(t.customers.get('c9')).resolves.toBeNull();
    await expect(t.customers.findByPhone(phone)).resolves.toBeNull();
    await expect(t.customers.list()).rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('refuses a reused transaction ID as a conflict value', async () => {
    const t = setup({
      'POST /bills': { status: 409, json: { message: 'This transaction ID was already used' } },
    });

    const result = await t.bills.recordPayment({
      bookingId: 'b1',
      extraServiceIds: [],
      method: 'jazzcash',
      transactionId: 'TX1',
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'conflict', message: 'This transaction ID was already used' },
    });
  });
});

describe('answers the app does not understand', () => {
  it('fails clearly instead of building half an object', async () => {
    const t = setup({
      'GET /services': {
        json: [
          {
            id: 'sv1',
            name: 'Haircut',
            price: 1.5,
            durationMinutes: 30,
            reminderAfterDays: null,
            active: true,
          },
        ],
      },
      'GET /bookings': { json: [{ ...booking, startsAt: 'not a date' }] },
      'GET /staff': { json: { not: 'a list' } },
    });

    await expect(t.salon.listServices()).rejects.toMatchObject({ code: 'unknown' });
    await expect(t.bookings.listByDay('2026-12-03')).rejects.toMatchObject({ code: 'unknown' });
    await expect(t.salon.listStaff()).rejects.toMatchObject({ code: 'unknown' });
  });

  it('can stop listening for changes', () => {
    const t = setup({});
    const other = jest.fn();
    const stop = t.repositories.subscribe(other);
    stop();

    t.notified.mockClear();
    void t.auth.signOut();
    expect(other).not.toHaveBeenCalled();
  });
});
