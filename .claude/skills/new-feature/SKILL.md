---
name: new-feature
description: Scaffold or implement a feature module following the project's Clean Architecture. Use when adding business logic or a new feature folder.
---
1. Read `CLAUDE.md`, `src/features/CLAUDE.md` and the feature's `CLAUDE.md`. For a brand-new feature, create the folder layout and write its `CLAUDE.md` from `docs/templates/feature-spec.md`.
2. List open questions that block the work and ask the user only about those.
3. Build inside out, testing each step: entities and repository contract in `core` -> mock implementation in `shared/data` with role checks -> read hook -> feature rules in `domain/`.
4. Export the public API from `index.ts` and add the guarded route.
5. Run `npm run verify`.
6. Update the feature `CLAUDE.md` (status, ticked criteria, notes) and the status table.
