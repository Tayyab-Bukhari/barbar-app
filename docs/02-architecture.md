# Architecture

Clean Architecture: business types and rules in the middle know nothing about React Native or the
backend. Screens are grouped by feature. The backend is a separate REST API in `server/`.

```
 src/app (routes) ──> features (screens + feature rules) ──> core <── shared/data/api ──HTTP──> server/
                              │                                ▲
                              └──> shared (ui, theme, hooks) ──┘
 src/di builds the API repositories at startup
```

## Layers
| Layer | Holds | May import |
|-------|-------|------------|
| core | entities, repository contracts, shared rules | nothing else |
| features/*/domain | rules used by one feature | own domain, `@/core` |
| features/*/presentation | screens, components | domain, `@/core`, `@/shared` (not `data`), other features' public API |
| shared | UI, theme, i18n, hooks, API client | `@/core`, `@/shared` |
| app | routes, guards | features' public API, `@/shared`, `@/di` |
| di | construction and wiring | `@/core`, `@/shared` |
| server | REST API, database, all security rules | separate package |

ESLint (`eslint.config.js`) enforces the main boundaries by import path; reviewers watch for logic in
the wrong place. Why repositories are shared and not per feature: `adr/0005-shared-repositories.md`.

## Data flow (book a slot)
1. `BookingScreen` collects the choice in local state; `useSlots` lists times (`GET /bookings/slots`).
2. On submit, `useAction` runs `bookings.create` from `useRepositories()`.
3. `shared/data/api` sends `POST /bookings`; the server checks role, availability and the database
   rejects overlaps, then answers with the booking or a 409.
4. The answer is validated with zod and returned as a `Result`; success notifies subscribers;
   `syncQueryCache` refreshes queries; screens re-render.

## Sessions
Login returns a 15-minute access token and a 30-day refresh token. The client keeps the access token in
memory and the refresh token in secure storage, renews on a 401 (one renewal shared by all waiting
calls), and signs out when renewal is refused. Cached data is cleared when the user changes.

## State
| Kind | Tool |
|------|------|
| Server data, caching | TanStack Query (`shared/hooks/use-data.ts`) |
| Live updates | refresh after the user's own writes, plus polling every 30 s on the queue and day board |
| Writes | `useAction` (pending, error, double-tap guard) |
| Screen state | `useState` |

Changes made by other people appear at the next poll. WebSockets can replace polling later.

## Errors
Reads reject with an `AppError`; writes return a `Result`. HTTP status becomes an error code
(400 validation, 401/403 unauthorized, 404 not-found, 409/429 conflict, network failure `network`).
UI shows `strings.errors[code]`. Version 1 does not queue offline writes.

## Tests
Screen tests use a fake backend (`src/test/mock-backend`) that no shipped code imports. The real rules
are tested in `server/test` against PostgreSQL.

## Routing
One route folder per role, guarded in `src/app/_layout.tsx`. See `src/app/CLAUDE.md`.
