# Feature: front-desk (screen 4/11, Aaj ki Bookings)

**Role:** Reception · **Blueprint:** page 7 · **Status:** built, uses the API

Reception sees every booking and walk-in for today in one place, with time and stylist.

## Screen
- Header "Aaj ki bookings", subtitle with date
- Summary card: total customers, Booking count, Walk-in count
- Stylist strip: name with Busy (copper) or Free (green)
- Timeline rows: time, customer, services · stylist, status pill "Ho gaya" / "Chal raha" / "Aane wala|wali"
- Reception tabs: Aaj (active), Walk-in, Billing, More

## Blueprint requirements
- Today's total customers
- Bookings and walk-ins counted separately
- Which stylist is busy or free
- Status per booking: upcoming, in progress, done

## Original plan (see code for actual names)
- `WatchTodayBookings(salonId)`
- `SummariseDay(bookings)`
- `GetStylistAvailability(bookings, staff)`
- `UpdateBookingStatus(id, status)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `DaySummary { total, booked, walkIn }`

## Rules and decisions
- Allowed transitions: upcoming -> in-progress -> done; upcoming -> cancelled | no-show.
- A stylist is busy when they own an in-progress booking.
- Sort by start time.
- Gendered Hinglish ("wala"/"wali") needs a gender field or a neutral label: open question.

## Edge cases to test
- Empty day
- Two devices updating one booking
- Late customer
- Offline: show cached list marked stale

## Working notes
**Built:** Today board with counts, stylist availability and status actions (tap a booking).
- Reception and staff can both move status.

Where these notes differ from the sections above, the notes and the code are correct.
