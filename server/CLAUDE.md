@AGENTS.md

# Aapka Salon API (`server/`)

REST API for the app in the parent folder. NestJS 12 (ESM), PostgreSQL, Prisma 7.
Setup: `../docs/12-api-setup.md`. Endpoints: `../docs/13-api-reference.md`.
Contract the app expects: `../src/core/domain/repositories.ts` (response shapes in
`../src/shared/data/api/schemas.ts`; change both sides together).

## Commands (run inside `server/`, use npm and Node 24)
| Task | Command |
|------|---------|
| Develop | `npm run start:dev` |
| Unit tests + build + lint | `npm run verify` |
| End-to-end tests (real database) | `TEST_DATABASE_URL=<db with "test" in its name> npm run test:e2e` |
| New migration | `npx prisma migrate dev --name <what>` then `npx prisma generate` |
| First owner | `npx prisma db seed` |

## Rules
1. Every route needs a token unless marked `@Public()`; restrict with `@Roles(...)`. A user who must
   change a temporary password reaches only `@AllowTemporaryPassword()` routes.
2. Roles, prices, totals and commission are decided here. Never trust values sent by the app.
3. Money is integer paisa. Times are `timestamptz`; salon days use Pakistan time (`common/salon-time.ts`).
4. Validate every body and query with a DTO. Unknown fields are rejected.
5. Rules that must never break (overlapping bookings, one customer in a chair, reused transaction
   IDs, duplicate tokens) are also enforced by the database. Migrations carry the SQL.
6. Secrets only in `.env`. Never log passwords, tokens or codes (the development OTP sender is the
   one exception and is refused in production).
7. Imports use the `.js` suffix (ESM). The generated Prisma client (`src/generated`) is not committed.
8. New rule or endpoint ships with an end-to-end test.

## DANGER: the end-to-end tests wipe the database
They refuse to run unless `TEST_DATABASE_URL` names a database containing "test", they never read
`.env`, and they check the real connection before wiping. Never weaken those checks. Never point
`TEST_DATABASE_URL` at a development or production database.
