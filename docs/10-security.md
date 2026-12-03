# Security and privacy

## Accounts
| Who | Signs up | Signs in |
|-----|----------|----------|
| Customer | themselves | mobile + 6-digit code |
| Reception, staff | owner adds their email | email + password, must change the temporary one |
| Owner | created by `npx prisma db seed` | email + password |

The account decides the role. There is no role picker. The portal cannot create owners.

## Access (enforced by the API and tested in `server/test`)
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
| Merchant tills, commission rates | no | tills yes | own rate | yes |
| Team, services, settings | no | no | no | yes |

Confirm the matrix with the salon owner: reception can currently read all bills.

## Authentication
- Customer codes: hashed, expire in 5 minutes, 5 attempts, 30 seconds between requests.
- Team passwords: argon2 hashes; an account locks for 15 minutes after 5 failures; the same message is
  shown for unknown email and wrong password.
- A temporary password allows only the password-change route until changed.
- Access tokens last 15 minutes; refresh tokens are random, stored hashed, rotated on use, and a reused
  one revokes all of that user's tokens. Deactivating a user ends their sessions at once.
- Per-address rate limits on login, codes and refresh.

## Before real use
- **SMS:** the development sender prints codes in the server log. The server refuses to start in
  production until a real `OtpSender` exists. `DEV_OTP_CODE` is refused in production.
- **Web:** the refresh token is in `sessionStorage` on web. Use an HttpOnly cookie before real customers
  use the web app. Set `CORS_ORIGIN` to your real address only.
- Use HTTPS only (the app refuses an `http://` API address in production builds unless local).
- Host PostgreSQL with backups and real authentication; set Express "trust proxy" behind a proxy.
- Rotate `JWT_SECRET` if it was ever shared.

## Secrets
Anything in `EXPO_PUBLIC_*` or the app bundle is public. Database, JWT, SMS, WhatsApp and payment keys
stay on the server. `server/.env` is never committed.

## Personal data
Collect the minimum, mask phones in lists, keep personal data out of logs, get consent for messages,
offer deletion. Get legal advice on current Pakistani data protection and messaging rules before launch.

## Tests that touch a database
`server` end-to-end tests wipe their database. They run only on a database whose name contains "test",
never read `.env`, and check the live connection first. (They once ran against a development database
before these checks existed: never weaken them.)
