# Barbar-app ("Aapka Salon")

Salon app built with React Native (Expo SDK 58, TypeScript, Expo Router). One app, 4 roles
(customer, reception, staff, owner/"malik") plus login: 11 screens. Source of truth for design and
behaviour: `Salon_App_Blueprint_PWS_Coding.pdf` (kept locally, not committed; if it is missing, use
the feature `CLAUDE.md` specs). Use npm, not yarn.

Colours come from `docs/06-design-system.md` (Navy & Copper), not from the blueprint.

Market: Pakistan (PKR, +92 mobiles, UTC+5, JazzCash and Easypaisa, Roman Urdu copy). Where the
blueprint (written for India: rupee sign, UPI) differs, these docs win.

**Status:** all screens and the admin portal run against the real API in `server/` (NestJS +
PostgreSQL). The app ships with **no dummy data**. Not done: real SMS, WhatsApp automation, wallet
API verification, deployment. See `docs/11-roadmap.md`.

## Commands
| Task | Command |
|------|---------|
| Run | `npm start` (then `i`, `a` or `w`) |
| Full check (required before "done") | `npm run verify` |
| One test | `npm test -- money` |
| E2E (needs a dev build) | `npm run test:e2e` |
| Add a native-aware package | `npx expo install <pkg>` |
| API (inside `server/`, Node 24) | see `server/CLAUDE.md` and `docs/12-api-setup.md` |
| Run app + API | start `server/` first (`npm run start:dev`), then `npm start` |

## Architecture in short
Feature-first Clean Architecture. Dependencies point inward: `presentation -> domain <- data`.

```
src/app            routes only (thin)
src/features/*     screens, hooks and feature rules
src/core           entities, repository contracts, shared rules (pure TypeScript)
src/shared         theme, UI kit, i18n, query hooks, API client (shared/data/api)
src/di             composition root: builds the API repositories
src/test           test helpers and a fake backend (tests only, never imported by the app)
server/            REST API (own package.json)
```
ESLint enforces these boundaries. Never silence the rule; fix the dependency.

## Non-negotiables
1. No hard-coded colours, font sizes, spacing or UI strings: use `@/shared/theme` and `@/shared/i18n`.
2. Money is integer `Paisa`. Days and times are Pakistan time: use `core/domain/salon-time`.
3. Writes return `Result`; screens handle loading, empty and error (`QueryState`, `useAction`).
4. Roles and money are decided by the server. Only customers can sign up; team accounts come from
   the admin portal. Never add dummy data or demo credentials to the app.
5. New business rules ship with tests. `npm run verify` passes.
6. No secrets in the repo or in `EXPO_PUBLIC_*`.
7. When a feature changes, update its `CLAUDE.md`.

## Where to look
| Need | File |
|------|------|
| Product and screens | `docs/01-product-overview.md` |
| Layers and data flow | `docs/02-architecture.md` |
| Folders and naming | `docs/03-project-structure.md` |
| Patterns with code | `docs/04-design-patterns.md` |
| Coding standards | `docs/05-coding-standards.md` |
| Colours, fonts, sizes | `docs/06-design-system.md` |
| Testing and test agents | `docs/07-testing-strategy.md` |
| Day-to-day workflow | `docs/08-workflow.md` |
| Data model and backend | `docs/09-data-model-and-backend.md` |
| Security and privacy | `docs/10-security.md` |
| Roadmap and open questions | `docs/11-roadmap.md` |
| API and database | `docs/12-api-setup.md`, `docs/13-api-reference.md`, `server/CLAUDE.md` |
| One screen's spec | `src/features/<name>/CLAUDE.md` |

## Danger
`server/` end-to-end tests wipe their database. Read `server/CLAUDE.md` before running or changing them.

## Claude tooling
- Skills: `/new-feature`, `/build-screen`, `/verify-work`
- Agents: `architecture-guardian`, `code-reviewer`, `test-engineer`, `ui-reviewer`,
  `security-reviewer`, `e2e-tester`
