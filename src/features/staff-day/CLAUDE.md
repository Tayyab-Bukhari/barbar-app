# Feature: staff-day (screen 7/11, Aaj ke Customers)

**Role:** Staff · **Blueprint:** page 10 · **Status:** built, uses the API

Each stylist sees their own list: who comes today, who is in the chair now, how much work is done.

## Screen
- Header "Aaj ke customers", subtitle stylist · chair
- Progress card: "Aaj: 12 customers", "Rs 4,300 ka kaam"
- Highlighted current customer with "ABHI" and a yellow "Pichli baar" note
- List with initials avatar, time, services, done check or "Next"
- Staff tabs: Aaj (active), History, Kamai, Profile

## Blueprint requirements
- Today's list with times
- Current customer on top
- Note from last visit
- Today's work value

## Original plan (see code for actual names)
- `WatchMyDay(staffId)`
- `SummariseMyWork(bookings, bills)`
- `StartService(bookingId)`
- `CompleteService(bookingId)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `StaffDay { current | null, upcoming[], done[], workTotal }`

## Rules and decisions
- Staff see only their own customers, enforced by the server.
- No customer phone numbers on this screen.
- Start/Complete actions are inferred (the mockup has no buttons): confirm who changes status.
- The "Kamai" tab has no mockup: confirm its content.

## Edge cases to test
- No customers today
- Between customers
- First-time customer (no note)
- Reassigned booking

## Working notes
**Built:** Stylist's day with current or next customer, note, start and finish.

Where these notes differ from the sections above, the notes and the code are correct.
