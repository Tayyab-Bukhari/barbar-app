# Security and privacy

## Accounts
| Who | Signs up | Signs in |
|-----|----------|----------|
| Customer | themselves | mobile + 6-digit code |
| Reception, staff | owner adds their email | email + password, must change the temporary one |
| Owner | created outside the app | email + password |

The account decides the role. There is no role picker. The portal cannot create owners.

## Access
| Data | Customer | Reception | Staff | Owner |
|------|----------|-----------|-------|-------|
| Own bookings and visits | yes | - | - | - |
| Queue (short names) | yes | yes | yes | yes |
| Today's bookings | own | all | own | all |
| Change booking status | no | yes | own | yes |
| Record payment | no | yes | no | yes |
| Customer list and history | own | yes | their customers | yes |
| Notes | read own | read | their customers | yes |
| Bills and commission | own bills | all bills | own | all |
| Team, services, settings | no | no | no | yes |

The mock enforces this and the tests check it, but **the mock runs on the device and protects
nothing**. The backend must enforce the same matrix (row-level rules). Confirm the matrix: today
reception can read all bills.

## Authentication
Mock: code expires in 5 minutes with 5 attempts; team login locks for 15 minutes after 5 failures.
The server also needs rate limits per number, address and device. Session id is in secure storage on
devices; on web use an HttpOnly cookie with the real backend. Cached data is cleared on user change.

## Before any real use
- Replace the mock; remove demo accounts and the demo hint cards.
- Make production builds fail if the data source is `mock`.

## Secrets
Anything in `EXPO_PUBLIC_*` or the app bundle is public. SMS, WhatsApp, payment and service keys stay
on the server.

## Personal data
Collect the minimum, mask phones, keep personal data out of logs, get consent for messages, offer
deletion. Get legal advice on current Pakistani data protection and messaging rules before launch.
