import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';

import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_OWNER_PASSWORD;
if (!email || !password)
  throw new Error('Set SEED_OWNER_EMAIL and SEED_OWNER_PASSWORD in .env');

const salon = await prisma.salon.upsert({
  where: { id: '00000000-0000-0000-0000-000000000001' },
  update: {},
  create: {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Aapka Salon',
    openMinutes: 600,
    closeMinutes: 1320,
  },
});

await prisma.user.upsert({
  where: { email },
  update: {},
  create: {
    salonId: salon.id,
    name: 'Owner',
    role: 'owner',
    email,
    passwordHash: await argon2.hash(password),
    mustChangePassword: false,
  },
});

await prisma.$disconnect();
console.log('Seed complete');
