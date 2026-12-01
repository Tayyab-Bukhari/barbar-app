# Data implementations
Implement the contracts in `core/domain/repositories.ts`.

## mock/
In-memory backend for development and tests. It behaves like a server: it checks roles, refuses
double bookings and double payments, and computes totals. **It is not security**: it runs on the
user's device, passwords are plain text and temporary passwords are predictable.

- `seed.ts`: fictional data relative to "now". Never add real people or real merchant numbers.
- A new rule here needs a test in `__tests__/`.

## Adding the real backend
Create a sibling folder, implement `Repositories`, map server rows to `core` entities there, and
select it in `src/di/create-repositories.ts`. Port the mock tests as the contract tests.
