# Data model and backend

Today: an in-memory **mock** (`src/shared/data/mock`) behind the contracts in
`core/domain/repositories.ts`. Proposed production backend: Supabase (`adr/0003-backend.md`, not
accepted yet).

Entities are defined in `core/domain/entities.ts`. Money is integer paisa. A visit is a paid bill.
Add `salonId` to every table so more branches remain possible.

## The real backend must
- Send and verify SMS codes; manage sessions; store one role per account.
- Invite team members by email with a one-time link (the mock shows a temporary password instead);
  use hashed passwords and random tokens.
- Reserve slots and issue daily tokens atomically.
- Compute bills, commission and earnings; reject reused transaction IDs.
- Push queue and today-board changes.
- Send scheduled WhatsApp reminders and queue alerts, with consent and opt-out.
- Enforce every rule the mock enforces (its tests describe them).

## Payments: JazzCash and Easypaisa
**Version 1 (built):** the owner enters the merchant till IDs. The customer pays the till; reception
confirms the money in the merchant app or SMS and records the transaction ID. Nothing is verified
automatically, so check the TIDs against the merchant statement.

**Version 2:** integrate each provider's merchant API from the server (never the app), verify signed
callbacks, and mark bills paid from them. This needs approved merchant accounts, sandbox credentials
and the providers' current API documentation. Credentials never go in this repo or the app.

## Other integrations
| Need | Note |
|------|------|
| SMS codes | provider that delivers to Pakistani networks; check sender registration rules |
| WhatsApp | Business Platform with approved templates and per-message cost; until then the app opens WhatsApp with a prepared message |
| Web hosting | for the admin portal; the host must serve `index.html` for all paths |

## Seed data
Fictional: stylists Raza, Sameer, Imran, Sana at 40%. Prices are placeholders for the owner to set.
