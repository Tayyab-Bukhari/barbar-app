# Coding standards

## TypeScript
- `strict` and `noUncheckedIndexedAccess` stay on. No `any`; use `unknown` and narrow.
- Avoid `as` and `!` except in validated constructors such as `paisa()`.
- Prefer `readonly` data, union types over `enum`, named exports (routes excepted).
- Validate external data (API, storage, deep links) with zod at the boundary.

## React and React Native
- Function components only. One main component per file; split near 150-200 lines.
- Derive values during render instead of syncing them with effects.
- React Compiler is on: add `useMemo`/`useCallback` only for a measured need.
- Long lists use `FlatList` with stable keys.
- Styles in `StyleSheet.create` or theme values; no magic numbers.
- Respect safe areas, keyboard, font scaling.

## Accessibility
Tap targets at least 48x48; `accessibilityRole`, label and state on touchables; never signal status
by colour alone (status pills carry text); WCAG AA contrast.

## Clean code
- Names say intent. Functions do one thing; prefer early returns.
- Comments explain why. Delete dead code.
- Reuse before writing: check `core` and `shared`.
- Add a dependency only with a clear need; install with `npx expo install`.

## Money, time, text
- `Paisa` for money; format only at display with `formatPKR`.
- Pass `now` into business logic. Store UTC instants; use `salon-time` for days and clock times.
- Every visible string comes from `@/shared/i18n`.

## Git
- Branches: `feat/booking-slots`, `fix/queue-eta`, `chore/...`
- Conventional Commits: `feat(booking): show full slots as disabled`
- Small pull requests; CI green before merge.
