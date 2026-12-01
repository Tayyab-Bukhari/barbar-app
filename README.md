# Aapka Salon

A salon management app for Pakistan: slot booking, live queue, visit reminders, walk-ins, billing
and staff commission. One React Native codebase for Android, iOS and web, with four roles and an
admin portal.

> **Status: demo.** All screens work on an in-memory sample backend. There is no real server, SMS,
> automatic WhatsApp or payment verification yet, so it is not ready for real customers.

## Screenshots

| Login | Slot booking | Live queue | Reminder |
|---|---|---|---|
| <img src="docs/screenshots/login.png" alt="Login" width="220"> | <img src="docs/screenshots/booking.png" alt="Slot booking" width="220"> | <img src="docs/screenshots/queue.png" alt="Live queue" width="220"> | <img src="docs/screenshots/reminder.png" alt="Reminder" width="220"> |

| Today | Billing | Stylist day | Earnings |
|---|---|---|---|
| <img src="docs/screenshots/reception.png" alt="Today" width="220"> | <img src="docs/screenshots/billing.png" alt="Billing" width="220"> | <img src="docs/screenshots/staff.png" alt="Stylist day" width="220"> | <img src="docs/screenshots/earnings.png" alt="Earnings" width="220"> |

**Admin portal (web)**

<img src="docs/screenshots/admin-team.png" alt="Admin portal team page" width="700">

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

## Getting started

You need Node 22.13 or newer. Use **npm** (the lockfile is `package-lock.json`).

```bash
git clone https://github.com/Tayyab-Bukhari/barbar-app.git
cd barbar-app
npm ci
cp .env.example .env
npm start          # then press w (web), i (iOS) or a (Android)
```

### Demo accounts

Fictional sample data. It resets when the app reloads.

| Who | Sign in with |
|-----|--------------|
| Customer in today's queue | `0300 1234567`, code `123456` |
| Customer with a reminder due | `0311 1234567`, code `123456` |
| Owner | `owner@aapkasalon.pk` / `Salon@123` |
| Reception | `reception@aapkasalon.pk` / `Salon@123` |
| Stylist | `raza@aapkasalon.pk` / `Salon@123` |

The admin portal is under Owner > Settings, or at `/admin/team` on web.

## Scripts

| Command | Does |
|---------|------|
| `npm start` | Start the development server |
| `npm run verify` | Types, lint, format and tests with coverage |
| `npm test` | Tests only |
| `npm run test:e2e` | Maestro flows (needs a development build) |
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

## Roadmap

- Real backend and API (accounts, access rules, SMS codes)
- Automatic WhatsApp messages
- JazzCash and Easypaisa merchant API verification
- App icon, splash screen, device testing and store release

Details and open questions: [docs/11-roadmap.md](docs/11-roadmap.md).

## Security

The sample backend runs on the device and **protects nothing**. Do not use it with real customer
data. A real server must enforce every access and payment rule: see
[docs/10-security.md](docs/10-security.md). Never commit `.env` files or keys.

## Documentation

- [Documentation index](docs/README.md): architecture, design system, testing, workflow
- [CLAUDE.md](CLAUDE.md): rules for AI coding assistants, with more context in each folder

## Credits

Screen concept based on the salon app blueprint by PWS Coding (not included in this repository).
