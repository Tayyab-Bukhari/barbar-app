# Test double backend
An in-memory fake of the API, used only by tests (screen tests and fixtures). It is **not shipped**:
nothing under `src/app`, `src/features` or `src/shared` may import it.

- Mirrors the rules of the real API loosely. The real rules are enforced and tested in `server/`
  (`server/test/*.e2e-spec.ts`).
- Fictional data only. Never add real people or real merchant numbers.
- If a screen test needs a new situation, add it here, not to the app.
