# API reference

Base address: `http://localhost:3000/api/v1`. JSON in and out. Money is integer paisa. Times are ISO
8601 (UTC); salon days are `YYYY-MM-DD` in Pakistan time. Send `Authorization: Bearer <accessToken>`
except on public routes. The source of truth is the code in `server/src` and the end-to-end tests in
`server/test`. The app reads these shapes in `src/shared/data/api/schemas.ts`.

Errors are `{ statusCode, message }`: 400 invalid input, 401 not signed in or wrong credentials,
403 not allowed, 404 not found, 409 conflict (taken slot, reused transaction ID, already paid),
429 too many attempts.

## Auth
| Method and path | Who | Body | Result |
|-----------------|-----|------|--------|
| `POST /auth/customer/signup` | public | `name`, `phone` | `{ sent }`. Account is created only when the code is verified |
| `POST /auth/customer/otp` | public | `phone` | `{ sent }`. Same answer whether or not an account exists |
| `POST /auth/customer/verify` | public | `phone`, `code` (6 digits) | `{ accessToken, refreshToken, session }`; 404 if no account and no sign-up |
| `POST /auth/team/login` | public | `email`, `password` | same; locks the account 15 minutes after 5 failures (429) |
| `POST /auth/refresh` | public | `refreshToken` | new pair; a reused token revokes the whole family |
| `POST /auth/logout` | public | `refreshToken` | `{ ok }` |
| `GET /auth/me` | any | | session `{ userId, name, role, mustChangePassword, customerId, staffId }` |
| `POST /auth/password` | team (even with a temporary password) | `newPassword` | new tokens; signs out other devices |

Codes expire after 5 minutes, allow 5 attempts, and can be re-requested after 30 seconds.
Access tokens last 15 minutes; refresh tokens 30 days.

## Salon
| Method and path | Who | Notes |
|-----------------|-----|-------|
| `GET /salon` | any | customers get empty merchant fields |
| `PUT /salon` | owner | name, opening and closing minutes, merchant title, JazzCash and Easypaisa tills |
| `GET /services` | any | |
| `POST /services`, `PUT /services/:id` | owner | `name`, `price` (paisa), `durationMinutes`, `reminderAfterDays`, `active` |
| `GET /staff` | any | customers see active stylists only and no commission rates |

## Team (owner only)
| Method and path | Notes |
|-----------------|-------|
| `GET /team` | reception and stylists |
| `POST /team` | `name`, `email`, `role` (`reception`/`staff`), `chair`, `commissionPercent`; returns a one-time `temporaryPassword` |
| `PATCH /team/:userId` | `{ active }`; deactivating ends all sessions at once |
| `POST /team/:userId/reset-password` | new `temporaryPassword` |
| `PUT /team/staff/:staffId/commission` | `{ percent }` |

## Bookings, queue
| Method and path | Who | Notes |
|-----------------|-----|-------|
| `GET /bookings?day=` | any | customers and stylists get only their own |
| `GET /bookings/slots?day=&serviceIds=a,b&staffId=` | customer, reception, owner | half-hour grid inside opening hours |
| `GET /queue` | any | today's waiting and in-progress; other customers by first name and initial |
| `POST /bookings` | customer | `serviceIds`, `staffId` or null, `startsAt`; 409 if the slot was just taken |
| `POST /bookings/walk-in` | reception, owner | `phone`, `name` (new customers), `serviceIds`, `staffId` |
| `PATCH /bookings/:id/status` | reception, stylist (own), owner | `upcoming → in-progress → done`, or cancel / no-show; one customer in a chair per stylist |

## Customers, bills
| Method and path | Who | Notes |
|-----------------|-----|-------|
| `GET /customers` | reception, staff (own), owner | |
| `GET /customers/by-phone?phone=` | reception, owner | 404 if unknown |
| `GET /customers/:id` | any | customers can open only themselves |
| `PUT /customers/:id/note` | staff (own), owner | |
| `GET /bills?from=&to=` | reception, staff (own), owner | up to 366 days |
| `GET /customers/:id/bills` | any | customers see only their own |
| `POST /bills` | reception, owner | `bookingId`, `extraServiceIds`, `method`, `transactionId`; total and commission computed on the server |

JazzCash and Easypaisa payments are confirmed by reception, who enters the transaction ID from the
merchant app or SMS. The server only guarantees an ID is not used twice per wallet. Automatic
verification needs the providers' merchant APIs (see `09-data-model-and-backend.md`).
