# Feature: earnings (screen 9/11, Roz ki Kamai)

**Role:** Owner (Malik) · **Blueprint:** page 12 · **Status:** built, uses the API

The owner sees the whole day's accounts on one screen: earnings, customers, service split.

## Screen
- Header "Roz ki kamai"
- Gradient hero: total, customer count badge, "Cash Rs … · wallet Rs …"
- Three stat tiles: Customers, Booking, Walk-in
- "Service wise" horizontal bars with amounts
- "Is hafte" 7-day bar chart, best day in accent with caption
- Owner tabs: Kamai (active), Staff, Customers, Settings

## Blueprint requirements
- Today's earnings: cash + wallet
- Today's customers: booked + walk-in
- Earnings by service
- Weekly chart

**Optional (not in v1):** Monthly report download

## Original plan (see code for actual names)
- `GetDailyEarnings(date)`
- `GetWeeklyEarnings(weekStart)`
- `BreakdownByService(bills)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `DailyEarnings { total, cash, upi, customers, booked, walkIn, byService[] }`

## Rules and decisions
- Only paid bills count.
- cash + upi = total = sum(byService); test this invariant.
- Owner only, enforced by the server.
- Charts need a text equivalent for screen readers.
- "Customers" and "Settings" tabs have no mockup.

## Edge cases to test
- Zero earnings
- Bill corrected after day end
- Week not finished
- Discounts split across services

## Working notes
**Built:** Daily total by payment method, counts, service split and 7-day chart.
- Counts are paid bills, not bookings.

Where these notes differ from the sections above, the notes and the code are correct.
