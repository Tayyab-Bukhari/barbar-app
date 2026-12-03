import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  anonymous,
  createTeam,
  customerLogin,
  PASSWORD,
  SALON_ID,
  startApp,
  teamLogin,
  type Harness,
} from './helpers.js';

let h: Harness;
beforeAll(async () => (h = await startApp()));
afterAll(async () => h.close());
beforeEach(async () => h.reset());

describe('who can do what', () => {
  it.each([
    ['POST', '/team'],
    ['GET', '/team'],
    ['POST', '/services'],
    ['PUT', '/salon'],
    ['GET', '/customers'],
    ['POST', '/bills'],
  ] as const)('keeps %s %s closed to a customer', async (method, path) => {
    const customer = await customerLogin(h.app, '03001234567');
    const call =
      method === 'GET'
        ? customer.get(path)
        : method === 'PUT'
          ? customer.put(path, {})
          : customer.post(path, {});
    expect([403]).toContain((await call).status);
  });

  it.each(['reception', 'staff'] as const)(
    'keeps owner-only routes closed to %s',
    async (role) => {
      const login = await (
        await createTeam(h, role, `${role}@test.pk`)
      ).login();
      await login.get('/team').expect(403);
      await login
        .post('/services', { name: 'Zed', price: 100, durationMinutes: 30 })
        .expect(403);
      await login.put('/salon', { name: 'X' }).expect(403);
    },
  );

  it('ends access the moment an account is deactivated', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const member = await createTeam(h, 'reception', 'r@test.pk');
    const reception = await member.login();
    await reception.get('/services').expect(200);

    await owner.patch(`/team/${member.user.id}`, { active: false }).expect(200);
    await reception.get('/services').expect(401);
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: reception.refreshToken })
      .expect(401);
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'r@test.pk', password: PASSWORD })
      .expect(401);

    await owner.patch(`/team/${member.user.id}`, { active: true }).expect(200);
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'r@test.pk', password: PASSWORD })
      .expect(200);
  });
});

describe('team management', () => {
  const invite = {
    name: 'Kashif',
    email: 'kashif@test.pk',
    role: 'staff',
    chair: 5,
    commissionPercent: 35,
  };

  it('adds a stylist with a chair and a commission rate', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    await owner.post('/team', invite).expect(201);

    const team = (await owner.get('/team').expect(200)).body;
    const kashif = team.find(
      (m: { email: string }) => m.email === 'kashif@test.pk',
    );
    expect(kashif).toMatchObject({
      role: 'staff',
      active: true,
      invitePending: true,
    });
    const staff = (await owner.get('/staff').expect(200)).body;
    expect(staff).toEqual([
      expect.objectContaining({
        id: kashif.staffId,
        name: 'Kashif',
        chair: 5,
        commissionPercent: 35,
        active: true,
      }),
    ]);
  });

  it('refuses duplicate emails, taken chairs, and out-of-range values', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    await owner.post('/team', invite).expect(201);

    await owner.post('/team', { ...invite, chair: 6 }).expect(409);
    await owner
      .post('/team', { ...invite, email: 'other@test.pk' })
      .expect(409);
    await owner
      .post('/team', { ...invite, email: 'a@test.pk', chair: 0 })
      .expect(400);
    await owner
      .post('/team', {
        ...invite,
        email: 'b@test.pk',
        chair: 7,
        commissionPercent: 140,
      })
      .expect(400);
    await owner
      .post('/team', { ...invite, email: 'c@test.pk', role: 'owner' })
      .expect(400);
    await owner.post('/team', { ...invite, email: 'bad' }).expect(400);
  });

  it('resets a password, forcing a change again', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const member = await createTeam(h, 'reception', 'r@test.pk');
    const reset = await owner
      .post(`/team/${member.user.id}/reset-password`)
      .expect(200);

    await anonymous(h.app)
      .post('/auth/team/login', { email: 'r@test.pk', password: PASSWORD })
      .expect(401);
    const login = await anonymous(h.app)
      .post('/auth/team/login', {
        email: 'r@test.pk',
        password: reset.body.temporaryPassword,
      })
      .expect(200);
    expect(login.body.session.mustChangePassword).toBe(true);
  });

  it('changes a commission rate and cannot touch other salons or owners', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const stylist = await createTeam(h, 'staff', 's@test.pk');

    await owner
      .put(`/team/staff/${stylist.staffId}/commission`, { percent: 45 })
      .expect(200);
    expect((await owner.get('/staff')).body[0].commissionPercent).toBe(45);
    await owner
      .put(`/team/staff/${stylist.staffId}/commission`, { percent: 101 })
      .expect(400);
    await owner
      .put('/team/staff/00000000-0000-4000-8000-000000000009/commission', {
        percent: 10,
      })
      .expect(404);
    const ownerRow = await h.prisma.user.findFirstOrThrow({
      where: { role: 'owner' },
    });
    await owner.patch(`/team/${ownerRow.id}`, { active: false }).expect(404);
    await owner.patch('/team/not-a-uuid', { active: false }).expect(400);
  });
});

describe('salon and services', () => {
  it('lets the owner edit settings and services, with validation', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const salon = {
      name: 'New Name',
      openMinutes: 600,
      closeMinutes: 1320,
      merchantTitle: 'Shop',
      jazzCashTill: '111',
      easypaisaTill: '222',
    };

    await owner.put('/salon', salon).expect(200);
    expect((await owner.get('/salon')).body).toEqual(salon);
    await owner
      .put('/salon', { ...salon, openMinutes: 1300, closeMinutes: 600 })
      .expect(400);
    await owner.put('/salon', { ...salon, name: 'X' }).expect(400);

    const created = await owner
      .post('/services', {
        name: 'Facial',
        price: 150_000,
        durationMinutes: 45,
        reminderAfterDays: 45,
      })
      .expect(201);
    await owner
      .post('/services', { name: 'Facial', price: 1, durationMinutes: 15 })
      .expect(409);
    await owner
      .post('/services', { name: 'Free', price: 0, durationMinutes: 15 })
      .expect(400);
    await owner
      .post('/services', { name: 'Fraction', price: 1.5, durationMinutes: 15 })
      .expect(400);
    await owner
      .put(`/services/${created.body.id}`, {
        name: 'Facial',
        price: 160_000,
        durationMinutes: 45,
        active: false,
      })
      .expect(200);

    const list = (await owner.get('/services')).body;
    expect(
      list.find((s: { name: string }) => s.name === 'Facial'),
    ).toMatchObject({ price: 160_000, active: false, reminderAfterDays: null });
    await owner
      .put('/services/00000000-0000-4000-8000-000000000009', {
        name: 'Ghost',
        price: 100,
        durationMinutes: 15,
      })
      .expect(404);
  });

  it('hides merchant accounts and commission rates from customers', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    await createTeam(h, 'staff', 's@test.pk', { commissionPercent: 40 });
    await h.prisma.salon.update({
      where: { id: SALON_ID },
      data: {
        jazzCashTill: '123',
        easypaisaTill: '456',
        merchantTitle: 'Shop',
      },
    });
    const customer = await customerLogin(h.app, '03001234567');

    expect((await customer.get('/salon')).body).toMatchObject({
      jazzCashTill: '',
      easypaisaTill: '',
      merchantTitle: '',
    });
    expect((await customer.get('/staff')).body[0].commissionPercent).toBe(0);
    expect((await owner.get('/salon')).body.jazzCashTill).toBe('123');
    expect((await owner.get('/staff')).body[0].commissionPercent).toBe(40);
  });

  it('shows customers only active stylists', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const away = await createTeam(h, 'staff', 'away@test.pk', { chair: 2 });
    await createTeam(h, 'staff', 'here@test.pk', { chair: 1 });
    await owner.patch(`/team/${away.user.id}`, { active: false }).expect(200);
    const customer = await customerLogin(h.app, '03001234567');

    expect((await customer.get('/staff')).body).toHaveLength(1);
    expect((await owner.get('/staff')).body).toHaveLength(2);
  });
});
