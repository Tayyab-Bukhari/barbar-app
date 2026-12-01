---
name: build-screen
description: Build one blueprint screen's UI. Use when asked to build or change any of the 11 screens.
---
1. Read the feature `CLAUDE.md` and open the matching blueprint page.
2. Confirm the domain and data it needs exist; if not, run the `new-feature` steps first.
3. Reuse `@/shared/ui`; add missing generic components there with tests.
4. Build the screen in `presentation/` with hooks calling use cases. Theme tokens and i18n only.
5. Cover loading, empty, error and offline states, and accessibility labels.
6. Add the thin route in `src/app` (see `src/app/CLAUDE.md`).
7. Add component tests, then run `npm run verify`.
8. Run the app and compare with the blueprint. Ask the `ui-reviewer` agent for a second look.
