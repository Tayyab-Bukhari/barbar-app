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

const TOMORROW = () => dayAfter(1);
const at = (day: string, hhmm: string) =>
  new Date(`${day}T${hhmm}:00+05:00`).toISOString();

async function services() {
  const rows = await h.prisma.service.findMany();
  const id = (name: string) => rows.find((s) => s.name === name)!.id;
  return { haircut: id('Haircut'), beard: id('Beard') };
}

async function setup() {
  const raza = await createTeam(h, 'staff', 'raza@test.pk', {
    name: 'Raza',
    chair: 1,
  });
  const sameer = await createTeam(h, 'staff', 'sameer@test.pk', {
    name: 'Sameer',
    chair: 2,
  });
  const reception = await (
    await createTeam(h, 'reception', 'r@test.pk')
  ).login();
  return { raza, sameer, reception, svc: await services() };
}

describe('slots and booking', () => {
  it('lists half-hour slots and marks taken ones unavailable', async () => {
    const { svc } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const day = TOMORROW();

    const free = (
      await customer
        .get(`/bookings/slots?day=${day}&serviceIds=${svc.haircut}`)
        .expect(200)
    ).body;
    expect(free).toHaveLength(48);
    expect(free.every((s: { available: boolean }) => s.available)).toBe(true);

    // Both stylists busy at 10:00 makes that slot unavailable.
    const other = await customerLogin(h.app, '03111234567', 'Other One');
    for (const who of [customer, other]) {
      await who
        .post('/bookings', {
          serviceIds: [svc.haircut],
          startsAt: at(day, '10:00'),
        })
        .expect(201);
    }
    const after = (
      await customer.get(`/bookings/slots?day=${day}&serviceIds=${svc.haircut}`)
    ).body;
    expect(
      after.find((s: { startsAt: string }) => s.startsAt === at(day, '10:00'))
        .available,
    ).toBe(false);
    expect(
      after.find((s: { startsAt: string }) => s.startsAt === at(day, '10:30'))
        .available,
    ).toBe(true);
  });

  it('takes the combined duration into account', async () => {
    const { svc, raza } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const day = TOMORROW();
    // Raza has 10:30-11:00 booked; haircut + beard needs 45 minutes.
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        staffId: raza.staffId,
        startsAt: at(day, '10:30'),
      })
      .expect(201);

    const slots = (
      await customer.get(
        `/bookings/slots?day=${day}&serviceIds=${svc.haircut},${svc.beard}&staffId=${raza.staffId}`,
      )
    ).body;
    const state = (time: string) =>
      slots.find((s: { startsAt: string }) => s.startsAt === at(day, time))
        .available;
    expect(state('10:00')).toBe(false);
    expect(state('09:30')).toBe(true);
    expect(state('11:00')).toBe(true);
  });

  it('gives each booking the next token of its day', async () => {
    const { svc } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const day = TOMORROW();

    const a = await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '10:00'),
      })
      .expect(201);
    const b = await customer
      .post('/bookings', {
        serviceIds: [svc.beard],
        startsAt: at(day, '12:00'),
      })
      .expect(201);
    const nextDay = await customer
      .post('/bookings', {
        serviceIds: [svc.beard],
        startsAt: at(dayAfter(2), '12:00'),
      })
      .expect(201);

    expect([a.body.token, b.body.token, nextDay.body.token]).toEqual([1, 2, 1]);
    expect(a.body).toMatchObject({
      status: 'upcoming',
      source: 'booking',
      durationMinutes: 30,
      customerName: 'Customer One',
      startedAt: null,
    });
  });

  it('assigns the lowest free chair when any stylist will do', async () => {
    const { svc, raza, sameer } = await setup();
    const day = TOMORROW();
    const first = await (
      await customerLogin(h.app, '03001234567')
    )
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '10:00'),
      })
      .expect(201);
    const second = await (
      await customerLogin(h.app, '03111234567', 'Two')
    )
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '10:00'),
      })
      .expect(201);

    expect([first.body.staffId, second.body.staffId]).toEqual([
      raza.staffId,
      sameer.staffId,
    ]);
  });

  it('refuses a double booking, and lets only one of two simultaneous requests win', async () => {
    const { svc, raza } = await setup();
    const day = TOMORROW();
    const a = await customerLogin(h.app, '03001234567');
    const b = await customerLogin(h.app, '03111234567', 'Two');
    const request = {
      serviceIds: [svc.haircut],
      staffId: raza.staffId,
      startsAt: at(day, '15:00'),
    };

    const results = await Promise.all([
      a.post('/bookings', request),
      b.post('/bookings', request),
    ]);
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    expect(await h.prisma.booking.count()).toBe(1);

    // Overlapping start, and a back-to-back booking.
    await a
      .post('/bookings', { ...request, startsAt: at(day, '15:30') })
      .expect(201);
    await b
      .post('/bookings', { ...request, startsAt: at(day, '15:30') })
      .expect(409);
  });

  it('refuses past times, off-grid times, closed hours and bad services', async () => {
    const { svc } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const day = TOMORROW();
    await h.prisma.salon.updateMany({
      data: { openMinutes: 600, closeMinutes: 1320 },
    });

    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(dayAfter(-1), '12:00'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '10:15'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '09:30'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '21:45'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(dayAfter(90), '12:00'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: ['00000000-0000-4000-8000-000000000009'],
        startsAt: at(day, '12:00'),
      })
      .expect(400);
    await customer
      .post('/bookings', { serviceIds: [], startsAt: at(day, '12:00') })
      .expect(400);
    await customer
      .post('/bookings', { serviceIds: [svc.haircut], startsAt: 'tomorrow' })
      .expect(400);
    await h.prisma.service.update({
      where: { id: svc.beard },
      data: { active: false },
    });
    await customer
      .post('/bookings', {
        serviceIds: [svc.beard],
        startsAt: at(day, '12:00'),
      })
      .expect(400);
    await customer
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(day, '10:00'),
      })
      .expect(201);
  });

  it('is for customers only', async () => {
    const { svc, reception } = await setup();
    await reception
      .post('/bookings', {
        serviceIds: [svc.haircut],
        startsAt: at(TOMORROW(), '10:00'),
      })
      .expect(403);
  });
});

describe('who sees which bookings', () => {
  it('shows customers and stylists only their own', async () => {
    const { svc, raza, sameer, reception } = await setup();
    const day = TOMORROW();
    const a = await customerLogin(h.app, '03001234567');
    const b = await customerLogin(h.app, '03111234567', 'Two');
    await a
      .post('/bookings', {
        serviceIds: [svc.haircut],
        staffId: raza.staffId,
        startsAt: at(day, '10:00'),
      })
      .expect(201);
    await b
      .post('/bookings', {
        serviceIds: [svc.haircut],
        staffId: sameer.staffId,
        startsAt: at(day, '11:00'),
      })
      .expect(201);

    expect((await a.get(`/bookings?day=${day}`)).body).toHaveLength(1);
    expect(
      (await (await raza.login()).get(`/bookings?day=${day}`)).body,
    ).toHaveLength(1);
    expect((await reception.get(`/bookings?day=${day}`)).body).toHaveLength(2);
    await a.get('/bookings?day=2026-13-45').expect(400);
    await a.get('/bookings').expect(400);
  });
});

describe('walk-ins and the queue', () => {
  it('queues a new customer and then refuses a repeat', async () => {
    const { svc, raza, reception } = await setup();
    const body = {
      phone: '0345 5550000',
      name: 'Rehan Malik',
      serviceIds: [svc.haircut],
      staffId: raza.staffId,
    };

    const first = await reception.post('/bookings/walk-in', body).expect(201);
    expect(first.body).toMatchObject({
      source: 'walk-in',
      token: 1,
      status: 'upcoming',
      customerName: 'Rehan Malik',
    });
    await reception.post('/bookings/walk-in', body).expect(409);
    await reception
      .post('/bookings/walk-in', { ...body, phone: '03005550001', name: '' })
      .expect(400);
    await reception
      .post('/bookings/walk-in', {
        ...body,
        phone: '03005550001',
        serviceIds: [],
      })
      .expect(400);
    await reception
      .post('/bookings/walk-in', {
        ...body,
        phone: '03005550002',
        staffId: '00000000-0000-4000-8000-000000000009',
      })
      .expect(404);
    expect(
      (await reception.get('/customers/by-phone?phone=03455550000').expect(200))
        .body.name,
    ).toBe('Rehan Malik');
    await reception.get('/customers/by-phone?phone=03455559999').expect(404);
  });

  it('puts a walk-in after the stylist has finished the current customer', async () => {
    const { svc, raza, reception } = await setup();
    const one = await reception
      .post('/bookings/walk-in', {
        phone: '03005550001',
        name: 'One',
        serviceIds: [svc.haircut],
        staffId: raza.staffId,
      })
      .expect(201);
    const two = await reception
      .post('/bookings/walk-in', {
        phone: '03005550002',
        name: 'Two',
        serviceIds: [svc.beard],
        staffId: raza.staffId,
      })
      .expect(201);

    expect(new Date(two.body.startsAt).getTime()).toBeGreaterThanOrEqual(
      new Date(one.body.startsAt).getTime() + 30 * 60_000,
    );
    expect(two.body.token).toBe(2);
  });

  it('shows a masked queue with the signed-in customer marked', async () => {
    const { svc, raza, sameer, reception } = await setup();
    const me = await customerLogin(h.app, '03001234567', 'Ahmed Khan');
    await reception
      .post('/bookings/walk-in', {
        phone: '03111234567',
        name: 'Bilal Shah',
        serviceIds: [svc.haircut],
        staffId: raza.staffId,
      })
      .expect(201);
    await reception
      .post('/bookings/walk-in', {
        phone: '03001234567',
        name: 'Ahmed Khan',
        serviceIds: [svc.beard],
        staffId: sameer.staffId,
      })
      .expect(201);

    const queue = (await me.get('/queue').expect(200)).body;
    expect(
      queue.map((q: { displayName: string; isMine: boolean }) => [
        q.displayName,
        q.isMine,
      ]),
    ).toEqual([
      ['Bilal S.', false],
      ['Ahmed K.', true],
    ]);
    expect(JSON.stringify(queue)).not.toMatch(/\+92|Shah|Khan/);
  });

  it('lists in-progress customers first', async () => {
    const { svc, raza, sameer, reception } = await setup();
    const a = await reception
      .post('/bookings/walk-in', {
        phone: '03111234567',
        name: 'First One',
        serviceIds: [svc.haircut],
        staffId: raza.staffId,
      })
      .expect(201);
    const b = await reception
      .post('/bookings/walk-in', {
        phone: '03001234567',
        name: 'Second Two',
        serviceIds: [svc.beard],
        staffId: sameer.staffId,
      })
      .expect(201);
    await reception
      .patch(`/bookings/${b.body.id}/status`, { status: 'in-progress' })
      .expect(200);

    const queue = (await reception.get('/queue')).body;
    expect(
      queue.map((q: { token: number; status: string }) => [q.token, q.status]),
    ).toEqual([
      [b.body.token, 'in-progress'],
      [a.body.token, 'upcoming'],
    ]);
  });

  it('is for reception and the owner only', async () => {
    const { svc, raza } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const stylist = await raza.login();
    const body = {
      phone: '03005550001',
      name: 'One',
      serviceIds: [svc.haircut],
      staffId: raza.staffId,
    };

    await customer.post('/bookings/walk-in', body).expect(403);
    await stylist.post('/bookings/walk-in', body).expect(403);
    await (
      await teamLogin(h.app, 'owner@test.pk')
    )
      .post('/bookings/walk-in', body)
      .expect(201);
  });
});

describe('status changes', () => {
  async function queued(
    reception: Client,
    staffId: string | null,
    serviceId: string,
    phone = '03005550001',
  ) {
    return (
      await reception
        .post('/bookings/walk-in', {
          phone,
          name: 'Walk In',
          serviceIds: [serviceId],
          staffId,
        })
        .expect(201)
    ).body;
  }

  it('moves forward only', async () => {
    const { svc, raza, reception } = await setup();
    const booking = await queued(reception, raza.staffId, svc.haircut);

    const started = await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'in-progress' })
      .expect(200);
    expect(started.body.status).toBe('in-progress');
    expect(started.body.startedAt).toBeTruthy();
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'upcoming' })
      .expect(409);
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'cancelled' })
      .expect(409);
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'done' })
      .expect(200);
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'done' })
      .expect(409);
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'flying' })
      .expect(400);
    await reception
      .patch('/bookings/00000000-0000-4000-8000-000000000009/status', {
        status: 'done',
      })
      .expect(404);
  });

  it('allows one customer in the chair per stylist', async () => {
    const { svc, raza, reception } = await setup();
    const first = await queued(
      reception,
      raza.staffId,
      svc.haircut,
      '03005550001',
    );
    const second = await queued(
      reception,
      raza.staffId,
      svc.beard,
      '03005550002',
    );

    await reception
      .patch(`/bookings/${first.id}/status`, { status: 'in-progress' })
      .expect(200);
    await reception
      .patch(`/bookings/${second.id}/status`, { status: 'in-progress' })
      .expect(409);
    await reception
      .patch(`/bookings/${first.id}/status`, { status: 'done' })
      .expect(200);
    await reception
      .patch(`/bookings/${second.id}/status`, { status: 'in-progress' })
      .expect(200);
  });

  it('frees the time of a cancelled booking', async () => {
    const { svc, raza, reception } = await setup();
    const customer = await customerLogin(h.app, '03001234567');
    const day = TOMORROW();
    const request = {
      serviceIds: [svc.haircut],
      staffId: raza.staffId,
      startsAt: at(day, '10:00'),
    };

    const booking = (await customer.post('/bookings', request).expect(201))
      .body;
    await customer.post('/bookings', request).expect(409);
    await reception
      .patch(`/bookings/${booking.id}/status`, { status: 'cancelled' })
      .expect(200);
    await customer.post('/bookings', request).expect(201);
  });

  it('lets a stylist move only their own customers; customers cannot', async () => {
    const { svc, raza, sameer, reception } = await setup();
    const razas = await queued(reception, raza.staffId, svc.haircut);
    const customer = await customerLogin(h.app, '03111234567');

    await (
      await sameer.login()
    )
      .patch(`/bookings/${razas.id}/status`, { status: 'in-progress' })
      .expect(403);
    await customer
      .patch(`/bookings/${razas.id}/status`, { status: 'in-progress' })
      .expect(403);
    await (
      await raza.login()
    )
      .patch(`/bookings/${razas.id}/status`, { status: 'in-progress' })
      .expect(200);
  });
});
