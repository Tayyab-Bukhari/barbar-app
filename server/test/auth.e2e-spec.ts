import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  anonymous,
  client,
  createTeam,
  customerLogin,
  OTP,
  PASSWORD,
  startApp,
  teamLogin,
  type Harness,
} from './helpers.js';

let h: Harness;
beforeAll(async () => (h = await startApp()));
afterAll(async () => h.close());
beforeEach(async () => h.reset());

describe('team login', () => {
  it('returns tokens and the session', async () => {
    const res = await anonymous(h.app)
      .post('/auth/team/login', {
        email: ' Owner@Test.pk ',
        password: PASSWORD,
      })
      .expect(200);

    expect(res.body.session).toMatchObject({
      name: 'Owner',
      role: 'owner',
      mustChangePassword: false,
      customerId: null,
      staffId: null,
    });
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();
    await client(h.app, res.body.accessToken).get('/auth/me').expect(200);
  });

  it('gives the same answer for an unknown email and a wrong password', async () => {
    const unknown = await anonymous(h.app).post('/auth/team/login', {
      email: 'nobody@test.pk',
      password: 'x',
    });
    const wrong = await anonymous(h.app).post('/auth/team/login', {
      email: 'owner@test.pk',
      password: 'x',
    });

    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('locks an account after five wrong passwords, even for the right one', async () => {
    for (let i = 0; i < 5; i += 1) {
      await anonymous(h.app)
        .post('/auth/team/login', { email: 'owner@test.pk', password: 'wrong' })
        .expect(401);
    }
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'owner@test.pk', password: PASSWORD })
      .expect(429);

    await h.prisma.user.updateMany({
      data: { lockedUntil: new Date(Date.now() - 1000) },
    });
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'owner@test.pk', password: PASSWORD })
      .expect(200);
  });

  it('refuses customers, deactivated accounts and malformed input', async () => {
    await customerLogin(h.app, '03001234567');
    await h.prisma.user.updateMany({
      where: { role: 'customer' },
      data: { passwordHash: 'x' },
    });
    const reception = await createTeam(h, 'reception', 'r@test.pk');
    await h.prisma.user.update({
      where: { id: reception.user.id },
      data: { active: false },
    });

    await anonymous(h.app)
      .post('/auth/team/login', { email: 'r@test.pk', password: PASSWORD })
      .expect(401);
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'not-an-email', password: PASSWORD })
      .expect(400);
    await anonymous(h.app)
      .post('/auth/team/login', {
        email: 'owner@test.pk',
        password: PASSWORD,
        role: 'owner',
      })
      .expect(400);
  });
});

describe('temporary passwords', () => {
  it('lets a new member in only to change the password', async () => {
    const owner = await teamLogin(h.app, 'owner@test.pk');
    const invite = await owner
      .post('/team', {
        name: 'Hina',
        email: 'Hina@Test.pk',
        role: 'reception',
        chair: 0,
        commissionPercent: 0,
      })
      .expect(201);
    const temporary = invite.body.temporaryPassword as string;
    expect(temporary).toMatch(/^(?=.*[A-Za-z])(?=.*\d).{12}$/);

    const first = await anonymous(h.app)
      .post('/auth/team/login', { email: 'hina@test.pk', password: temporary })
      .expect(200);
    const hina = client(h.app, first.body.accessToken, first.body.refreshToken);
    expect(first.body.session.mustChangePassword).toBe(true);

    await hina.get('/auth/me').expect(200);
    await hina.get('/services').expect(403);
    await hina.get('/queue').expect(403);

    await hina.post('/auth/password', { newPassword: 'short' }).expect(400);
    await hina.post('/auth/password', { newPassword: temporary }).expect(400);
    const changed = await hina
      .post('/auth/password', { newPassword: 'Better-Pass-9' })
      .expect(200);

    expect(changed.body.session.mustChangePassword).toBe(false);
    const after = client(h.app, changed.body.accessToken);
    await after.get('/services').expect(200);
    // The old session was signed out.
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: first.body.refreshToken })
      .expect(401);
    await anonymous(h.app)
      .post('/auth/team/login', { email: 'hina@test.pk', password: temporary })
      .expect(401);
  });
});

describe('customer sign-up and login', () => {
  const phone = '+923001234567';

  it('creates a customer only after the code is verified', async () => {
    await anonymous(h.app)
      .post('/auth/customer/signup', {
        name: 'Ahmed Khan',
        phone: '0300 1234567',
      })
      .expect(200);
    expect(await h.prisma.user.count({ where: { role: 'customer' } })).toBe(0);

    const res = await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: OTP })
      .expect(200);
    expect(res.body.session).toMatchObject({
      name: 'Ahmed Khan',
      role: 'customer',
      staffId: null,
    });
    expect(res.body.session.customerId).toBeTruthy();
    expect(await h.prisma.customer.count({ where: { phone } })).toBe(1);
  });

  it('logs an existing customer in without creating a second account', async () => {
    const first = await customerLogin(h.app, phone);
    // A real second request needs the 30 second resend gap.
    await h.prisma.otpCode.deleteMany();
    await anonymous(h.app).post('/auth/customer/otp', { phone }).expect(200);
    const again = await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: OTP })
      .expect(200);

    expect(again.body.session.customerId).toBe(first.session.customerId);
    expect(await h.prisma.user.count({ where: { role: 'customer' } })).toBe(1);
  });

  it('does not create an account from a login request', async () => {
    await anonymous(h.app).post('/auth/customer/otp', { phone }).expect(200);
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: OTP })
      .expect(404);
  });

  it('rejects wrong, reused, expired and over-tried codes', async () => {
    await anonymous(h.app)
      .post('/auth/customer/signup', { name: 'Ahmed Khan', phone })
      .expect(200);
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: '000000' })
      .expect(400);
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: '12' })
      .expect(400);
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: OTP })
      .expect(200);
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone, code: OTP })
      .expect(400);

    await h.prisma.otpCode.deleteMany();
    await anonymous(h.app)
      .post('/auth/customer/signup', {
        name: 'Ahmed Khan',
        phone: '+923111234567',
      })
      .expect(200);
    for (let i = 0; i < 5; i += 1) {
      await anonymous(h.app)
        .post('/auth/customer/verify', {
          phone: '+923111234567',
          code: '000000',
        })
        .expect(400);
    }
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone: '+923111234567', code: OTP })
      .expect(400);

    await h.prisma.otpCode.updateMany({
      data: { attempts: 0, expiresAt: new Date(Date.now() - 1000) },
    });
    await anonymous(h.app)
      .post('/auth/customer/verify', { phone: '+923111234567', code: OTP })
      .expect(400);
  });

  it('asks for a pause before sending another code', async () => {
    await anonymous(h.app).post('/auth/customer/otp', { phone }).expect(200);
    await anonymous(h.app).post('/auth/customer/otp', { phone }).expect(429);
  });

  it('validates the name and the Pakistani number', async () => {
    await anonymous(h.app)
      .post('/auth/customer/signup', { name: 'A', phone })
      .expect(400);
    await anonymous(h.app)
      .post('/auth/customer/signup', { name: 'Ahmed', phone: '12345' })
      .expect(400);
    await anonymous(h.app)
      .post('/auth/customer/signup', { name: 'Ahmed', phone: '+919812345678' })
      .expect(400);
  });

  it('keeps the history of a customer first added as a walk-in', async () => {
    const reception = await (
      await createTeam(h, 'reception', 'r@test.pk')
    ).login();
    const staff = await createTeam(h, 'staff', 's@test.pk');
    const service = await h.prisma.service.findFirstOrThrow({
      where: { name: 'Haircut' },
    });
    await reception
      .post('/bookings/walk-in', {
        phone,
        name: 'Walk In',
        serviceIds: [service.id],
        staffId: staff.staffId,
      })
      .expect(201);
    const walkInCustomer = await h.prisma.customer.findFirstOrThrow({
      where: { phone },
    });

    const signedUp = await customerLogin(h.app, phone, 'Walk In');
    expect(signedUp.session.customerId).toBe(walkInCustomer.id);
    expect(await h.prisma.customer.count({ where: { phone } })).toBe(1);
  });
});

describe('sessions', () => {
  it('rotates refresh tokens and treats a reused one as theft', async () => {
    const first = await anonymous(h.app)
      .post('/auth/team/login', { email: 'owner@test.pk', password: PASSWORD })
      .expect(200);
    const second = await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: first.body.refreshToken })
      .expect(200);
    expect(second.body.refreshToken).not.toBe(first.body.refreshToken);
    await client(h.app, second.body.accessToken).get('/auth/me').expect(200);

    // The old token comes back: everything is revoked, including the new one.
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: first.body.refreshToken })
      .expect(401);
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: second.body.refreshToken })
      .expect(401);
  });

  it('signs out by revoking the refresh token', async () => {
    const login = await anonymous(h.app)
      .post('/auth/team/login', { email: 'owner@test.pk', password: PASSWORD })
      .expect(200);
    await anonymous(h.app)
      .post('/auth/logout', { refreshToken: login.body.refreshToken })
      .expect(200);
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: login.body.refreshToken })
      .expect(401);
    await anonymous(h.app)
      .post('/auth/refresh', { refreshToken: 'x'.repeat(30) })
      .expect(401);
  });

  it('rejects calls without a valid token', async () => {
    await anonymous(h.app).get('/services').expect(401);
    await client(h.app, 'garbage').get('/services').expect(401);
  });
});
