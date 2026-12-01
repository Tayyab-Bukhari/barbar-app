# shared
Reusable code. Must not import from `features` or `di`.

| Folder | Contents |
|--------|----------|
| `theme/` | design tokens |
| `ui/` | UI kit: presentational, no data fetching |
| `i18n/` | all user-facing strings |
| `hooks/` | query hooks over repositories, `useAction` for writes |
| `data/` | repository implementations (`mock/`), session storage |
| `di/` | React context that supplies repositories and the clock |
| `lib/` | WhatsApp links, home route, query cache sync |
| `config/` | environment and demo constants |

Screens never import `data/`; ESLint blocks it.

## UI kit
`Screen`, `Section`, `AppText`, `Button`, `TextField`, `ChipGroup`, `SegmentedControl`, `Card`,
`HeroCard`, `InverseCard`, `NoteCard`, `StatTile`, `Avatar`, `StatusPill`, `BookingStatusPill`,
`ListRow`, `ProgressBar`, `BarChart`, `QueryState`, `EmptyState`, `ErrorText`, `RoleTabs`
(import `RoleTabs` from `@/shared/ui/role-tabs`). Check here before creating a component.
