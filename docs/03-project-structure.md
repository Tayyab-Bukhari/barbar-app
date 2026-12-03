# Project structure

```
Barbar-app/
├── CLAUDE.md, AGENTS.md, README.md
├── .claude/            agents, skills, settings
├── .github/            CI and pull request template
├── .maestro/           end-to-end flows
├── .vscode/            editor settings
├── assets/             images, fonts
├── docs/               documentation, decisions, templates
├── server/             REST API (NestJS, PostgreSQL, Prisma); own package.json
└── src/
    ├── app/            routes: (auth) customer reception staff owner admin
    ├── core/           entities, repository contracts, rules
    ├── di/             composition root
    ├── shared/         theme ui i18n hooks data di lib config
    ├── test/           test fixtures, render helper, screen tests
    └── features/
        ├── auth/  booking/  queue/  reminders/
        ├── front-desk/  walk-in/  billing/
        ├── staff-day/  customer-history/
        ├── earnings/  commission/
        └── profile/  customers/  admin/
            CLAUDE.md, index.ts, domain/, presentation/, __tests__/
```

## Where does it go?
| You are writing | Put it in |
|-----------------|-----------|
| A rule used by one feature | `features/x/domain/usecases` |
| A rule or entity used by several, or enforced by the backend | `core/domain` |
| A backend operation | contract in `core/domain/repositories.ts`, endpoint in `server/`, call in `shared/data/api` |
| A read hook | `shared/hooks/use-data.ts` |
| A screen | `features/x/presentation/screens` + a route in `app` |
| A component used by one feature | `features/x/presentation/components` |
| A generic component | `shared/ui` |
| A colour, size or font | `shared/theme` |
| User-facing text | `shared/i18n` |

## Naming
| Item | Convention | Example |
|------|------------|---------|
| Files and folders | kebab-case | `booking-screen.tsx` |
| Components, types | PascalCase | `BookingScreen`, `Slot` |
| Functions, variables | camelCase | `getAvailableSlots` |
| Hooks | `use-*.ts` / `useX` | `use-queue.ts` |
| Use cases | verb first | `create-booking.ts` |
| Repository implementations | `*-repository.ts` / `*-repositories.ts` | `auth-repository.ts` |
| Tests | `*.test.ts(x)` in `__tests__/` | |

Add `index.ts` barrels only at module boundaries (`core`, a feature root, a `shared` subfolder).
