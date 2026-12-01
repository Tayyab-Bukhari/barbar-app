# Features

One folder per blueprint screen, plus screens the blueprint lacked. Read the feature's own `CLAUDE.md` before changing it.

| # | Screen | Role | Folder | Status |
|---|--------|------|--------|--------|
| 1 | Slot Booking | Customer | `booking` | built (mock) |
| 2 | Live Queue | Customer | `queue` | built (mock) |
| 3 | Reminder | Customer | `reminders` | built (mock) |
| 4 | Aaj ki Bookings | Reception | `front-desk` | built (mock) |
| 5 | Walk-in Entry | Reception | `walk-in` | built (mock) |
| 6 | Billing | Reception | `billing` | built (mock) |
| 7 | Aaj ke Customers | Staff | `staff-day` | built (mock) |
| 8 | Customer History | Staff | `customer-history` | built (mock) |
| 9 | Roz ki Kamai | Owner (Malik) | `earnings` | built (mock) |
| 10 | Staff Commission | Owner (Malik) | `commission` | built (mock) |
| 11 | Login | All roles | `auth` | built (mock) |
| - | Profile, More, Settings | All | `profile` | built (mock) |
| - | Customers | Owner | `customers` | built (mock) |
| - | Admin portal | Owner | `admin` | built (mock) |

## Shape of a feature
```
<feature>/
  index.ts        public API: the only import path for outsiders
  domain/usecases pure rules used only by this feature
  presentation/   screens, components, hooks
  __tests__/      tests
```
Create only the folders you need. Data access goes through repositories (`@/shared/hooks`,
`useRepositories`); contracts live in `core`, implementations in `shared/data`.
- Inside a feature use relative imports. Across features use `@/features/<name>`.
- Code used by two or more features moves to `core/` (rules, entities) or `shared/` (UI, helpers).
