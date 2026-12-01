# Barbar-app ("Aapka Salon")

Salon app built with React Native (Expo SDK 58, TypeScript, Expo Router). One app, 4 roles
(customer, reception, staff, owner/"malik") plus login: 11 screens. Source of truth for design and
behaviour: `Salon_App_Blueprint_PWS_Coding.pdf` (kept locally, not committed; if it is missing, use
the feature `CLAUDE.md` specs). Use npm, not yarn.

Colours come from `docs/06-design-system.md` (Navy & Copper), not from the blueprint.

Market: Pakistan (PKR, +92 mobiles, UTC+5, JazzCash and Easypaisa, Roman Urdu copy). Where the
blueprint (written for India: rupee sign, UPI) differs, these docs win.

**Status:** all screens and the admin portal work on an in-memory mock backend. There is no real
backend, SMS, WhatsApp automation or payment API yet. See `docs/11-roadmap.md`.

## Commands
| Task | Command |
|------|---------|
| Run | `npm start` (then `i`, `a` or `w`) |
| Full check (required before "done") | `npm run verify` |
| One test | `npm test -- money` |
| E2E (needs a dev build) | `npm run test:e2e` |
| Add a native-aware package | `npx expo install <pkg>` |

## Architecture in short
Feature-first Clean Architecture. Dependencies point inward: `presentation -> domain <- data`.

```
src/app            routes only (thin)
src/features/*     screens, hooks and feature rules
src/core           entities, repository contracts, shared rules (pure TypeScript)
src/shared         theme, UI kit, i18n, query hooks, data implementations
src/di             composition root: picks the data implementation
```
ESLint enforces these boundaries. Never silence the rule; fix the dependency.

## Non-negotiables
1. No hard-coded colours, font sizes, spacing or UI strings: use `@/shared/theme` and `@/shared/i18n`.
2. Money is integer `Paisa`. Days and times are Pakistan time: use `core/domain/salon-time`.
3. Writes return `Result`; screens handle loading, empty and error (`QueryState`, `useAction`).
4. Roles and money are decided by the server (the mock enforces the same rules). Only customers
   can sign up; team accounts come from the admin portal.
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
| One screen's spec | `src/features/<name>/CLAUDE.md` |

## Claude tooling
- Skills: `/new-feature`, `/build-screen`, `/verify-work`
- Agents: `architecture-guardian`, `code-reviewer`, `test-engineer`, `ui-reviewer`,
  `security-reviewer`, `e2e-tester`
