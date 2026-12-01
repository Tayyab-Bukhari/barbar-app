# Testing strategy

| Level | Scope | Tool | Share |
|-------|-------|------|-------|
| Unit | core, use cases, mappers | Jest | most |
| Integration | repository + mock source, hooks | Jest, RNTL | some |
| Component | screens and UI kit | React Native Testing Library | some |
| End to end | key journeys | Maestro | few |
| Manual | salon pilot on real devices | checklist | before release |

## Rules
- Test behaviour, not implementation. Fakes over module mocks.
- Deterministic: inject time, no real network.
- Every bug fix starts with a failing test.
- Every screen tests loading, empty, error and success.
- Coverage gates (`jest.config.js`): overall 70% lines / 60% branches; `core` 95/90. Consider a 90% gate
  for feature `domain` folders.

## Must-test business risks
Double booking; duplicate token; queue position and wait estimate; status transitions; bill totals;
double payment; commission (40% of ₹14,600 = ₹5,840); payment methods add up to the total; reminder due date across
month ends; role access.

## What exists
- `src/core/__tests__`: money, phone, time, slot rules.
- `src/shared/data/__tests__`: login, access control, booking, walk-in, payments.
- `features/*/__tests__`: feature calculations.
- `src/test/__tests__/screens.test.tsx`: every screen renders for its role, plus key journeys.
- Not yet: Maestro journeys beyond the smoke flow, device testing, real backend tests.

## Testing agents (`.claude/agents`)
| Agent | When | Edits code? |
|-------|------|-------------|
| test-engineer | new logic or screen, bug reproduction | tests |
| e2e-tester | a journey is complete | flows |
| architecture-guardian | structure or dependency changes | no |
| code-reviewer | task implemented | no |
| ui-reviewer | UI changed | no |
| security-reviewer | auth, payment, personal data, release | no |

Ask for one by name, e.g. "use the test-engineer agent on billing". They run on request; CI runs
`npm run verify` automatically once the project is on GitHub. Backend access rules need their own
tests when the backend exists.
