# Roadmap

| Phase | Work | Status |
|-------|------|--------|
| 0 | Structure, tooling, theme, context | done |
| 1 | UI kit, navigation by role, login and sign-up | done |
| 2 | Customer, reception, staff, owner screens and admin portal | done |
| 3 | Backend: database, login, roles, every endpoint, end-to-end tests | done |
| 4 | App connected to the API, dummy data removed | done |
| 5 | Real SMS codes, invitation emails, WhatsApp automation, reminders | next |
| 6 | JazzCash and Easypaisa API verification | |
| 7 | Deployment, HTTPS, backups, icons, splash, device testing, pilot, store release | |

## Open questions
| # | Question | Blocks |
|---|----------|--------|
| 1 | Hosting provider for the API and database? | phase 7 |
| 2 | Customers: store app, web link, or both? (web needs an HttpOnly cookie) | release, web security |
| 3 | One salon or several branches? | data model |
| 4 | Are JazzCash / Easypaisa merchant accounts approved, and is API access available? | phase 5 |
| 5 | SMS and WhatsApp providers; who pays? | phases 4-5 |
| 6 | Should reception see all bills and revenue? | access rules |
| 7 | Commission before or after discount? Calendar or rolling week and month? | commission |
| 8 | Final salon name, logo, bundle id? | release |

## Not built yet
Customer cancel or reschedule; payment correction and refund; reassigning bookings of a stylist who
leaves; stylist leave and breaks; forgotten team password (owner resets it today); reminder opt-out;
English and Urdu text; dark theme; optional blueprint extras (advance payment, packages, photos,
reports, attendance).
