# core
Business types and rules shared across the app. Pure TypeScript.

- No imports from React, React Native, Expo, `shared`, `features` or `di`.
- `domain/entities.ts`, `domain/repositories.ts` (backend contract).
- `domain/money.ts` (`Paisa`, `formatPKR`), `phone.ts` (+92), `salon-time.ts` (UTC+5).
- `domain/rules/`: scheduling, booking status, service totals, validation. Both the UI and the mock
  backend use these; the real backend must apply the same rules.
- Export from `index.ts`; import as `@/core`.
- Coverage gate: 95% lines, 90% branches.
