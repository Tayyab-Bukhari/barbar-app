# Aapka Salon

A salon management app for Pakistan: slot booking, live queue, visit reminders, walk-ins, billing
and staff commission. One React Native codebase for Android, iOS and web, with four roles and an
admin portal.

> **Status:** every screen works against a real REST API and PostgreSQL database (in `server/`).
> Not done yet: real SMS codes, automatic WhatsApp messages, automatic JazzCash/Easypaisa
> verification, deployment. See [docs/11-roadmap.md](docs/11-roadmap.md).

## Screenshots

Taken from the web app running against the real API and an empty database.

| Slot booking | Booked, with token | Walk-in entry | Billing with Easypaisa |
|---|---|---|---|
| <img src="docs/screenshots/booking.png" alt="Slot booking" width="200"> | <img src="docs/screenshots/booked.png" alt="Booked, with token" width="200"> | <img src="docs/screenshots/walk-in.png" alt="Walk-in entry" width="200"> | <img src="docs/screenshots/billing.png" alt="Billing with Easypaisa" width="200"> |

| Stylist commission | Owner earnings | Staff commission | Customer profile |
|---|---|---|---|
| <img src="docs/screenshots/staff.png" alt="Stylist commission" width="200"> | <img src="docs/screenshots/earnings.png" alt="Owner earnings" width="200"> | <img src="docs/screenshots/commission.png" alt="Staff commission" width="200"> | <img src="docs/screenshots/profile.png" alt="Customer profile" width="200"> |

**Admin portal**

<img src="docs/screenshots/admin-team.png" alt="Admin team page" width="260">

## Features

| Role | Screens |
|------|---------|
| Customer | Sign up and log in with mobile + code, Home with reminder, slot booking, live queue, profile |
| Reception | Today's bookings, walk-in entry, billing (Cash, JazzCash, Easypaisa), more |
| Stylist | Today's customers, customer history and notes, own commission, profile |
| Owner | Daily earnings, staff commission, customers, settings |
| Admin portal (owner) | Team logins by email, services and rates, salon and merchant settings |

Prices are in PKR, mobile numbers use +92, times are Pakistan time and the interface is in Roman Urdu.

## Tech stack

React Native 0.88 · Expo SDK 58 · Expo Router · TypeScript (strict) · TanStack Query · Zod ·
Jest and React Native Testing Library · ESLint · Prettier · Maestro · GitHub Actions

**API:** NestJS 12 · PostgreSQL · Prisma 7 · Vitest

## Getting started

You need Node 24 (npm 11) and PostgreSQL. Full guide: [docs/12-api-setup.md](docs/12-api-setup.md).

```bash
git clone https://github.com/Tayyab-Bukhari/barbar-app.git
cd barbar-app

# 1. API (terminal 1)
cd server
cp .env.example .env          # fill in the values (database, secret, your owner login)
npm install
npx prisma migrate deploy
npx prisma db seed            # creates your owner login
npm run start:dev             # http://localhost:3000/api/v1

# 2. App (terminal 2, project root)
cp .env.example .env
npm ci
npm start                     # then press w (web), i (iOS) or a (Android)
```

Sign in as the owner (Salon team login), then add services and staff under Settings. Customers sign
up with a Pakistani mobile number; in development the code is `DEV_OTP_CODE` from `server/.env`.
Endpoints: [docs/13-api-reference.md](docs/13-api-reference.md).

## Scripts

| Command | Does |
|---------|------|
| `npm start` | Start the development server |
| `npm run verify` | Types, lint, format and tests with coverage |
| `npm test` | Tests only |
| `npm run test:e2e` | Maestro flows (needs a development build) |
| `cd server && npm run verify` | API build, lint and unit tests |
| `cd server && npm run test:e2e` | API end-to-end tests (separate test database) |
| `npm run format` | Format the code |

## Architecture

Clean Architecture with one folder per feature. ESLint enforces the layer boundaries.

```
src/
  app/        routes, guarded by role
  features/   screens and feature rules
  core/       entities, repository contracts, business rules (pure TypeScript)
  shared/     theme, UI kit, text, hooks, data implementations
  di/         chooses the data implementation
```

Screens depend only on repository contracts, so a real API can replace the sample backend.

Screens use repository contracts from `core`; `shared/data/api` implements them over HTTP against the
REST API in `server/` (NestJS, PostgreSQL, Prisma).

## Roadmap

- Real SMS codes and invitation emails
- Automatic WhatsApp messages
- JazzCash and Easypaisa merchant API verification
- App icon, splash screen, device testing and store release

Details and open questions: [docs/11-roadmap.md](docs/11-roadmap.md).

## Security

Roles, prices, totals and commission are decided by the API, never trusted from the app. Customers
sign up themselves; team accounts are created by the owner. Read [docs/10-security.md](docs/10-security.md)
before real use. Never commit `.env` files or keys.

## Documentation

- [Documentation index](docs/README.md): architecture, design system, testing, workflow
- [CLAUDE.md](CLAUDE.md): rules for AI coding assistants, with more context in each folder

## Credits

Screen concept based on the salon app blueprint by PWS Coding (not included in this repository).
