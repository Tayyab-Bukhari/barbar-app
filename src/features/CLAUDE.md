# Features

One folder per blueprint screen, plus screens the blueprint lacked. Read the feature's own `CLAUDE.md` before changing it.

| # | Screen | Role | Folder | Status |
|---|--------|------|--------|--------|
| 1 | Slot Booking | Customer | `booking` | built |
| 2 | Live Queue | Customer | `queue` | built |
| 3 | Reminder | Customer | `reminders` | built |
| 4 | Aaj ki Bookings | Reception | `front-desk` | built |
| 5 | Walk-in Entry | Reception | `walk-in` | built |
| 6 | Billing | Reception | `billing` | built |
| 7 | Aaj ke Customers | Staff | `staff-day` | built |
| 8 | Customer History | Staff | `customer-history` | built |
| 9 | Roz ki Kamai | Owner (Malik) | `earnings` | built |
| 10 | Staff Commission | Owner (Malik) | `commission` | built |
| 11 | Login | All roles | `auth` | built |
| - | Profile, More, Settings | All | `profile` | built |
| - | Customers | Owner | `customers` | built |
| - | Admin portal | Owner | `admin` | built |

## Shape of a feature
```
<feature>/
  index.ts        public API: the only import path for outsiders
  domain/usecases pure rules used only by this feature
  presentation/   screens, components, hooks
  __tests__/      tests
```
Create only the folders you need. Data access goes through repositories (`@/shared/hooks`,
`useRepositories`); contracts live in `core`, the HTTP implementation in `shared/data/api`, the endpoints in `server/`.
- Inside a feature use relative imports. Across features use `@/features/<name>`.
- Code used by two or more features moves to `core/` (rules, entities) or `shared/` (UI, helpers).
