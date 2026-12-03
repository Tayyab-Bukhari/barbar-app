# Data model and backend

The backend is `server/` (NestJS, PostgreSQL, Prisma): `docs/12-api-setup.md` to run it,
`docs/13-api-reference.md` for endpoints, `server/prisma/schema.prisma` for tables.

## Entities
| Table | Key fields |
|-------|-----------|
| Salon | name, opening and closing minutes, merchant title, JazzCash and Easypaisa till |
| User | role, email or phone, password hash, active, must-change-password, lockout counters |
| Staff | user, chair, commission percent |
| Customer | salon, phone (unique per salon), name, note, optional user |
| Service | name (unique per salon), price in paisa, duration, reminder days, active |
| Booking | customer, stylist, start, end, day, daily token, source, status, services |
| Bill, BillLine | total, wallet transaction ID, commission percent and prices copied at payment time |
| OtpCode, RefreshToken | hashed codes and tokens |

Shared types in the app: `src/core/domain/entities.ts`. Money is integer paisa. A visit is a paid bill.
`salonId` is on every table so more branches are possible later (today one salon: the first row).

## Rules the database enforces (not just the code)
- No two active bookings overlap for one stylist (exclusion constraint).
- One customer in the chair per stylist (partial unique index).
- Daily tokens are unique; a booking can be paid once; a transaction ID is unique per wallet.

## Payments: JazzCash and Easypaisa
**Built:** the owner stores the merchant till IDs. The customer pays the till; reception confirms the
money in the merchant app or SMS and records the transaction ID. Nothing is verified automatically, so
compare transaction IDs with the merchant statement.

**Next:** integrate each provider's merchant API from the server (never from the app), verify signed
callbacks and mark bills paid from them. This needs approved merchant accounts, sandbox credentials and
the providers' current API documentation. Credentials never go in this repository or the app.

## Other integrations still needed
| Need | Note |
|------|------|
| SMS codes | implement `OtpSender`; use a provider that delivers to Pakistani networks and check sender registration rules |
| Invitation email | to replace the one-time temporary password |
| WhatsApp | Business Platform with approved templates and per-message cost; until then the app opens WhatsApp with a prepared message |
| Reminders | a scheduled job on the server |
| Hosting | managed PostgreSQL with backups, HTTPS, secrets on the host |
