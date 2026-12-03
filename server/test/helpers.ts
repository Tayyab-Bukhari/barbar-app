import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import argon2 from 'argon2';
import supertest from 'supertest';

import { configureApp } from '../src/app.setup.js';
import { ConsoleOtpSender, OtpSender } from '../src/auth/otp-sender.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export const OTP = '123456';
export const PASSWORD = 'Right-Pass-123';
export const SALON_ID = '00000000-0000-0000-0000-000000000001';

/** The tests wipe every table, so they refuse to run anywhere except a database named *test*. */
function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !/test/i.test(new URL(url).pathname)) {
    throw new Error(
      'Set TEST_DATABASE_URL to a database whose name contains "test". It will be wiped.',
    );
  }
  return url;
}

export interface Harness {
  app: INestApplication;
  prisma: PrismaService;
  /** Wipes the database and creates the salon, the owner and two services. */
  reset(): Promise<void>;
  close(): Promise<void>;
}

export async function startApp(): Promise<Harness> {
  process.env.DATABASE_URL = testDatabaseUrl();
  process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
  process.env.DEV_OTP_CODE = OTP;

  // Imported only now: the module reads its settings when it is loaded, so they must be set first.
  const { AppModule } = await import('../src/app.module.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    // Rate limits are not under test here and would block rapid logins.
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .overrideProvider(OtpSender)
    .useValue(Object.assign(new ConsoleOtpSender(), { send: async () => {} }))
    .compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();
  const prisma = app.get(PrismaService);

  return {
    app,
    prisma,
    close: () => app.close(),
    async reset() {
      // Check the database we are really connected to, not just the setting we passed in.
      const [{ db }] = await prisma.$queryRawUnsafe<{ db: string }[]>(
        'SELECT current_database() AS db',
      );
      if (!/test/i.test(db))
        throw new Error(
          `Refusing to wipe "${db}": its name does not contain "test".`,
        );
      await prisma.$executeRawUnsafe(
        'TRUNCATE TABLE "BillLine","Bill","BookingService","Booking","Customer","Staff","RefreshToken","OtpCode","User","Service","Salon" CASCADE',
      );
      await prisma.salon.create({
        // Open all day so tests do not depend on the time they run.
        data: {
          id: SALON_ID,
          name: 'Test Salon',
          openMinutes: 0,
          closeMinutes: 1440,
        },
      });
      await prisma.user.create({
        data: {
          salonId: SALON_ID,
          name: 'Owner',
          role: 'owner',
          email: 'owner@test.pk',
          passwordHash: await argon2.hash(PASSWORD),
        },
      });
      await prisma.service.createMany({
        data: [
          {
            salonId: SALON_ID,
            name: 'Haircut',
            price: 50_000,
            durationMinutes: 30,
          },
          {
            salonId: SALON_ID,
            name: 'Beard',
            price: 30_000,
            durationMinutes: 15,
          },
        ],
      });
    },
  };
}

export interface Client {
  token: string;
  refreshToken: string;
  get(path: string): supertest.Test;
  post(path: string, body?: object): supertest.Test;
  put(path: string, body?: object): supertest.Test;
  patch(path: string, body?: object): supertest.Test;
}

export function client(
  app: INestApplication,
  token = '',
  refreshToken = '',
): Client {
  const server = app.getHttpServer();
  const auth = (req: supertest.Test) =>
    token ? req.set('authorization', `Bearer ${token}`) : req;
  return {
    token,
    refreshToken,
    get: (path) => auth(supertest(server).get(`/api/v1${path}`)),
    post: (path, body) =>
      auth(supertest(server).post(`/api/v1${path}`).send(body)),
    put: (path, body) =>
      auth(supertest(server).put(`/api/v1${path}`).send(body)),
    patch: (path, body) =>
      auth(supertest(server).patch(`/api/v1${path}`).send(body)),
  };
}

export const anonymous = (app: INestApplication) => client(app);

export async function teamLogin(
  app: INestApplication,
  email: string,
  password = PASSWORD,
) {
  const res = await anonymous(app)
    .post('/auth/team/login', { email, password })
    .expect(200);
  return client(app, res.body.accessToken, res.body.refreshToken);
}

/** Signs a customer up (or in) through the public endpoints. */
export async function customerLogin(
  app: INestApplication,
  phone: string,
  name = 'Customer One',
) {
  const anon = anonymous(app);
  await anon.post('/auth/customer/signup', { name, phone }).expect(200);
  const res = await anon
    .post('/auth/customer/verify', { phone, code: OTP })
    .expect(200);
  return {
    ...client(app, res.body.accessToken, res.body.refreshToken),
    session: res.body.session,
  };
}

/** Creates a reception or stylist account directly, ready to use (no forced password change). */
export async function createTeam(
  h: Harness,
  role: 'reception' | 'staff',
  email: string,
  options: { name?: string; chair?: number; commissionPercent?: number } = {},
) {
  const user = await h.prisma.user.create({
    data: {
      salonId: SALON_ID,
      name: options.name ?? email.split('@')[0]!,
      role,
      email,
      passwordHash: await argon2.hash(PASSWORD),
      staff:
        role === 'staff'
          ? {
              create: {
                salonId: SALON_ID,
                chair: options.chair ?? 1,
                commissionPercent: options.commissionPercent ?? 40,
              },
            }
          : undefined,
    },
    include: { staff: true },
  });
  return {
    user,
    staffId: user.staff?.id ?? null,
    login: () => teamLogin(h.app, email),
  };
}

export const dayAfter = (days: number, from = new Date()) => {
  const d = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  return new Date(d.getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
};
