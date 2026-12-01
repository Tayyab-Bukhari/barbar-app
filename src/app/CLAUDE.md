# Routes (Expo Router)
Every `.ts`/`.tsx` file here becomes a route, so put nothing else here.

A route file only renders a screen exported by a feature:
```tsx
export { BookingScreen as default } from '@/features/booking';
```

| Folder | Routes | Who |
|--------|--------|-----|
| `(auth)` | login, signup, verify-otp, team-login | signed out |
| root | change-password | team member with a temporary password |
| `customer` | home, booking, queue, profile | customer |
| `reception` | today, walk-in, billing, more | reception |
| `staff` | my-day, history, kamai, me | staff |
| `owner` | earnings, commission, customers, settings | owner |
| `admin` | team, services, salon | owner |

Guards are `Stack.Protected` in `_layout.tsx`; `shared/lib/home-route.ts` picks the start screen.
Guards are navigation only: the backend enforces access. A new route needs its guard checked.
