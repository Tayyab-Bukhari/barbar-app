# 0003. Backend
Status: **accepted** (2026-12-02)

**Context:** needs customer phone codes, team email login, live queue, relational data with money,
scheduled jobs and access rules. The owner asked for our own API rather than Supabase.

**Proposal:** NestJS REST API, PostgreSQL, Prisma, in `server/`. Setup: `../12-api-setup.md`.
**Alternatives:** Laravel, Express or Fastify, Django. Supabase was proposed earlier and dropped.
**Built:** `server/` implements every operation the app needs. The app ships no dummy data; a fake
backend exists only in `src/test` for screen tests.
