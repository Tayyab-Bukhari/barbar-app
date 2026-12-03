import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: {
    // `prisma generate` and CI builds never connect, so they work without a .env file.
    // Commands that do connect (migrate, seed) fail with a connection error if it is unset.
    url: process.env.DATABASE_URL ?? 'postgresql://database-url-not-set',
  },
});
