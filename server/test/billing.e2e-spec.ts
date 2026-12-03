import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  type Client,
  createTeam,
  customerLogin,
  dayAfter,
  startApp,
  teamLogin,
  type Harness,
} from './helpers.js';

let h: Harness;
beforeAll(async () => (h = await startApp()));
afterAll(async () => h.close());
beforeEach(async () => h.reset());

const TODAY = () => dayAfter(0);

async function setup() {
  const raza = await createTeam(h, 'staff', 'raza@test.pk', {
    name: 'Raza',
    chair: 1,
    commissionPercent: 40,
  });
  const sameer = await createTeam(h, 'staff', 'sameer@test.pk', {
    name: 'Sameer',
    chair: 2,
    commissionPercent: 30,
  });
  const reception = await (
    await createTeam(h, 'reception', 'r@test.pk')
  ).login();
  const rows = await h.prisma.service.findMany();
  const id = (name: string) => rows.find((s) => s.name === name)!.id;
  return {
    raza,
    sameer,
    reception,
    haircut: id('Haircut'),
    beard: id('Beard'),
  };
}

/** A finished service, ready to be paid. */
async function finished(
  reception: Client,
  staffId: string | null,
  serviceIds: string[],
  phone = '03005550001',
) {
  const booking = (
    await reception
      .post('/bookings/walk-in', {
        phone,
        name: 'Walk In',
        serviceIds,
        staffId,
      })
      .expect(201)
  ).body;
  await reception
    .patch(`/bookings/${booking.id}/status`, { status: 'in-progress' })
    .expect(200);
  await reception
    .patch(`/bookings/${booking.id}/status`, { status: 'done' })
    .expect(200);
  return booking;
}

describe('payments', () => {
  it('takes cash and computes the total on the server', async () => {
    const { raza, reception, haircut, beard } = await setup();
    const booking = await finished(reception, raza.staffId, [haircut]);

    const paid = await reception
      .post('/bills', {
        bookingId: booking.id,
        extraServiceIds: [beard],
        method: 'cash',
      })
      .expect(201);
    expect(paid.body).toMatchObject({
      total: 80_000,
      method: 'cash',
      transactionId: null,
      commissionPercent: 40,
      customerName: 'Walk In',
      staffId: raza.staffId,
      source: 'walk-in',
    });
    expect(paid.body.lines.map((l: { name: string }) => l.name)).toEqual([
      'Beard',
      'Haircut',
    ]);
  });

  it('needs a wallet transaction ID and never accepts it twice', async () => {
    const { raza, reception, haircut } = await setup();
    const one = await finished(
      reception,
      raza.staffId,
      [haircut],
      '03005550001',
    );
    const two = await finished(
      reception,
      raza.staffId,
      [haircut],
      '03005550002',
    );
    const pay = (bookingId: string, method: string, transactionId?: string) =>
      reception.post('/bills', {
        bookingId,
        extraServiceIds: [],
        method,
        transactionId,
      });

    await pay(one.id, 'jazzcash').expect(400);
    await pay(one.id, 'jazzcash', 'abc').expect(400);
    const paid = await pay(one.id, 'jazzcash', ' tx123456 ').expect(201);
    expect(paid.body.transactionId).toBe('TX123456');

    await pay(two.id, 'jazzcash', 'TX123456').expect(409);
    // The same text is allowed on the other wallet; it is a different system.
    await pay(two.id, 'easypaisa', 'TX123456').expect(201);
  });

  it('refuses unfinished work, double payment, unknown services and unknown bookings', async () => {
    const { raza, reception, haircut } = await setup();
    const waiting = (
      await reception
        .post('/bookings/walk-in', {
          phone: '03005550001',
          name: 'Walk In',
          serviceIds: [haircut],
          staffId: raza.staffId,
        })
        .expect(201)
    ).body;
    await reception
      .post('/bills', {
        bookingId: waiting.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(409);

    const done = await finished(
      reception,
      (await createTeam(h, 'staff', 'x@test.pk', { chair: 3 })).staffId,
      [haircut],
      '03005550002',
    );
    await reception
      .post('/bills', {
        bookingId: done.id,
        extraServiceIds: ['00000000-0000-4000-8000-000000000009'],
        method: 'cash',
      })
      .expect(400);
    await reception
      .post('/bills', {
        bookingId: done.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(201);
    await reception
      .post('/bills', {
        bookingId: done.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(409);
    await reception
      .post('/bills', {
        bookingId: '00000000-0000-4000-8000-000000000009',
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(404);
    await reception
      .post('/bills', {
        bookingId: done.id,
        extraServiceIds: [],
        method: 'bitcoin',
      })
      .expect(400);
  });

  it('is closed to customers and stylists', async () => {
    const { raza, reception, haircut } = await setup();
    const booking = await finished(reception, raza.staffId, [haircut]);
    const body = { bookingId: booking.id, extraServiceIds: [], method: 'cash' };

    await (
      await customerLogin(h.app, '03111234567')
    )
      .post('/bills', body)
      .expect(403);
    await (await raza.login()).post('/bills', body).expect(403);
  });

  it('keeps the price and commission rate a bill was made with', async () => {
    const { raza, reception, haircut } = await setup();
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const booking = await finished(reception, raza.staffId, [haircut]);
    await reception
      .post('/bills', {
        bookingId: booking.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(201);

    await owner
      .put(`/team/staff/${raza.staffId}/commission`, { percent: 60 })
      .expect(200);
    await h.prisma.service.update({
      where: { id: haircut },
      data: { price: 99_900 },
    });

    const [bill] = (
      await owner.get(`/bills?from=${TODAY()}&to=${TODAY()}`).expect(200)
    ).body;
    expect(bill).toMatchObject({ total: 50_000, commissionPercent: 40 });
  });
});

describe('reading bills', () => {
  it('shows stylists only their own bills and the owner everything', async () => {
    const { raza, sameer, reception, haircut, beard } = await setup();
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const a = await finished(reception, raza.staffId, [haircut], '03005550001');
    const b = await finished(reception, sameer.staffId, [beard], '03005550002');
    for (const booking of [a, b])
      await reception
        .post('/bills', {
          bookingId: booking.id,
          extraServiceIds: [],
          method: 'cash',
        })
        .expect(201);
    const range = `from=${TODAY()}&to=${TODAY()}`;

    expect((await owner.get(`/bills?${range}`)).body).toHaveLength(2);
    expect((await reception.get(`/bills?${range}`)).body).toHaveLength(2);
    expect(
      (await (await raza.login()).get(`/bills?${range}`)).body.map(
        (x: { staffId: string }) => x.staffId,
      ),
    ).toEqual([raza.staffId]);
    await (
      await customerLogin(h.app, '03111234567')
    )
      .get(`/bills?${range}`)
      .expect(403);
  });

  it('validates the date range and respects day boundaries', async () => {
    const { raza, reception, haircut } = await setup();
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const booking = await finished(reception, raza.staffId, [haircut]);
    await reception
      .post('/bills', {
        bookingId: booking.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(201);

    await owner.get(`/bills?from=${TODAY()}&to=${dayAfter(-1)}`).expect(400);
    await owner.get('/bills?from=2020-01-01&to=2026-12-01').expect(400);
    await owner.get('/bills?from=bad&to=bad').expect(400);
    expect(
      (await owner.get(`/bills?from=${dayAfter(1)}&to=${dayAfter(3)}`)).body,
    ).toEqual([]);
    expect(
      (await owner.get(`/bills?from=${dayAfter(-3)}&to=${dayAfter(1)}`)).body,
    ).toHaveLength(1);
  });

  it('lets a customer read only their own visits', async () => {
    const { raza, reception, haircut } = await setup();
    const me = await customerLogin(h.app, '03001234567', 'Ahmed Khan');
    const other = await customerLogin(h.app, '03111234567', 'Bilal Shah');
    const mine = await finished(
      reception,
      raza.staffId,
      [haircut],
      '03001234567',
    );
    await reception
      .post('/bills', {
        bookingId: mine.id,
        extraServiceIds: [],
        method: 'cash',
      })
      .expect(201);

    expect(
      (await me.get(`/customers/${me.session.customerId}/bills`).expect(200))
        .body,
    ).toHaveLength(1);
    expect(
      (await other.get(`/customers/${me.session.customerId}/bills`).expect(200))
        .body,
    ).toEqual([]);
    expect(
      (
        await (
          await raza.login()
        ).get(`/customers/${me.session.customerId}/bills`)
      ).body,
    ).toHaveLength(1);
  });
});

describe('customers and notes', () => {
  it('limits a stylist to customers they served, and notes to those', async () => {
    const { raza, sameer, reception, haircut } = await setup();
    await finished(reception, raza.staffId, [haircut], '03005550001');
    const customer = await h.prisma.customer.findFirstOrThrow();
    const razas = await raza.login();
    const sameers = await sameer.login();

    expect((await razas.get('/customers')).body).toHaveLength(1);
    expect((await sameers.get('/customers')).body).toEqual([]);
    await razas
      .put(`/customers/${customer.id}/note`, { note: '  Fade, side 2  ' })
      .expect(200);
    expect((await razas.get(`/customers/${customer.id}`)).body.note).toBe(
      'Fade, side 2',
    );
    await sameers
      .put(`/customers/${customer.id}/note`, { note: 'x' })
      .expect(403);
    await sameers.get(`/customers/${customer.id}`).expect(404);
    await razas
      .put(`/customers/${customer.id}/note`, { note: 'x'.repeat(501) })
      .expect(400);
    await razas
      .put('/customers/00000000-0000-4000-8000-000000000009/note', {
        note: 'x',
      })
      .expect(404);
  });

  it('lets a customer read only their own record, and reception cannot write notes', async () => {
    const { reception } = await setup();
    const me = await customerLogin(h.app, '03001234567', 'Ahmed Khan');
    const other = await customerLogin(h.app, '03111234567', 'Bilal Shah');

    expect(
      (await me.get(`/customers/${me.session.customerId}`).expect(200)).body,
    ).toMatchObject({ name: 'Ahmed Khan', phone: '+923001234567' });
    await me.get(`/customers/${other.session.customerId}`).expect(404);
    await reception
      .put(`/customers/${me.session.customerId}/note`, { note: 'x' })
      .expect(403);
    expect((await reception.get('/customers')).body).toHaveLength(2);
  });
});
