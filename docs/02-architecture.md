# Architecture

Clean Architecture: business types and rules in the middle know nothing about React Native or the
backend. Screens are grouped by feature.

```
 src/app (routes) ──> features (screens + feature rules) ──> core <── shared/data (backend)
                              │                                ▲
                              └──> shared (ui, theme, hooks) ──┘
 src/di chooses the data implementation at startup
```

## Layers
| Layer | Holds | May import |
|-------|-------|------------|
| core | entities, repository contracts, shared rules | nothing else |
| features/*/domain | rules used by one feature | own domain, `@/core` |
| features/*/presentation | screens, components | domain, `@/core`, `@/shared` (not `data`), other features' public API |
| shared | UI, theme, i18n, hooks, data implementations | `@/core`, `@/shared` |
| app | routes, guards | features' public API, `@/shared`, `@/di` |
| di | construction and wiring | `@/core`, `@/shared` |

ESLint (`eslint.config.js`) enforces the main boundaries by import path; reviewers watch for logic in
the wrong place. Why repositories are shared and not per feature: `adr/0005-shared-repositories.md`.

## Data flow (book a slot)
1. `BookingScreen` collects the choice in local state; `useSlots` lists times.
2. On submit, `useAction` runs `bookings.create` from `useRepositories()`.
3. The implementation checks role and availability (rules from `core`) and returns a `Result`.
4. On success it notifies subscribers; `syncQueryCache` refreshes queries; screens re-render.

## State
| Kind | Tool |
|------|------|
| Server data, caching | TanStack Query (`shared/hooks/use-data.ts`) |
| Live updates | repository `subscribe` + polling for the queue |
| Writes | `useAction` (pending, error, double-tap guard) |
| Screen state | `useState` |

Add a client state library only when state must cross screens and is not server data.
The query cache is cleared when the signed-in user changes.

## Errors and offline
Reads reject; writes return `Result`. UI shows `strings.errors[code]`. Cached data stays visible if a
refresh fails. Version 1 does not queue offline writes: tokens, slots and payments need the server.

## Routing
One route folder per role, guarded in `src/app/_layout.tsx`. See `src/app/CLAUDE.md`.
