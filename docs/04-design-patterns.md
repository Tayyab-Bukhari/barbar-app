# Design patterns

| Pattern | Used for | Example in code |
|---------|----------|-----------------|
| Repository | hide where data comes from | `core/domain/repositories.ts` |
| Pure rule / use case | testable business logic | `features/queue/domain/usecases/queue-position.ts` |
| Dependency injection | screens never know the backend; tests swap in a fake | `shared/di`, `src/di` |
| Result | explicit write failures | `core/result` |
| Observer | refresh after changes | `shared/lib/sync-query-cache.ts` |
| State transitions | booking status | `core/domain/rules/booking-status.ts` |
| Mapper | keep backend shapes out of `core` | needed with the real backend |

## Writing a screen
```tsx
const bills = useBills(today, today);          // read: shared hook
const { bills: repository } = useRepositories();
const action = useAction();                    // write state

<QueryState query={bills}>{(list) => <List items={list} />}</QueryState>
<ErrorText error={action.error} />
<Button label={strings.common.save} loading={action.pending}
  onPress={() => void action.run(() => repository.recordPayment(request), onPaid)} />
```
Calculations on the data go into a pure function in `domain/`, with a test.

## Adding a backend operation
1. Add it to the contract in `core`.
2. Build the endpoint in `server/` with its role check, a DTO and an end-to-end test; add it to
   `docs/13-api-reference.md`.
3. Add its zod schema in `src/shared/data/api/schemas.ts` and the call in the matching repository,
   with a test in `src/shared/data/api/__tests__`.
4. Add a read hook in `shared/hooks/use-data.ts` if screens need it.
5. If screen tests need it, add it to the fake in `src/test/mock-backend`.

## Avoid
- A screen importing `shared/data` or a backend SDK.
- Wrapper use cases that add no rule.
- Generic "base repository" abstractions.
- Copying server data into a global store.
