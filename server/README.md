# Aapka Salon API

NestJS + PostgreSQL + Prisma. Setup: [../docs/12-api-setup.md](../docs/12-api-setup.md).
Endpoints: [../docs/13-api-reference.md](../docs/13-api-reference.md).

```bash
cp .env.example .env      # fill in the values
npm install
npx prisma migrate deploy
npx prisma db seed        # creates your owner login from SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD
npm run start:dev         # http://localhost:3000/api/v1
```

`npm run verify` builds, lints and runs unit tests. `npm run test:e2e` runs the end-to-end tests
against a **separate test database** (see `CLAUDE.md`).
