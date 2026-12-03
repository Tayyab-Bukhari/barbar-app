# API client (`shared/data/api`)
Implements the contracts in `core/domain/repositories.ts` over HTTP against `server/`.

| File | Job |
|------|-----|
| `http.ts` | requests, bearer token, one shared token renewal, status to `AppError` mapping |
| `schemas.ts` | zod shape of every answer; turns dates and money into the app's types |
| `parse.ts` | one clear error when an answer does not match |
| `*-repository.ts` | one function per contract method; writes return `Result`, then notify |
| `index.ts` | `createApiRepositories({ baseUrl, storage })` |

- Change an endpoint in three places together: `server/`, `schemas.ts`, `docs/13-api-reference.md`.
- A missing record is `null` for `get` and `findByPhone`, not an error.
- `secure-token-storage.ts` keeps the refresh token (Keychain/Keystore; `sessionStorage` on web).
- No dummy data here. Tests use `src/test/fake-server.ts` (fake network) or `src/test/mock-backend`.
