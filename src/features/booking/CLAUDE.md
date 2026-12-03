# Feature: booking (screen 1/11, Slot Booking)

**Role:** Customer · **Blueprint:** page 4 · **Status:** built, uses the API

The customer picks service, stylist and time from home, so the slot is fixed before arriving.

## Screen
- Header "Slot book karo", subtitle "Service, stylist, time — line ka jhanjhat nahi"
- 2-column service cards with icon, name, price; multi-select with check mark
- Stylist chips: "Koi bhi" + each stylist
- Day chips: "Aaj" + next 4 days
- 3-column time grid in 30-minute steps; full slots struck through and disabled
- Summary line (services · stylist · time) with total
- Gradient button "Slot book karo"
- Customer tabs: Home, Booking (active), Queue, Profile

## Blueprint requirements
- Service list with rates
- Stylist choice, or any
- Day and time slot
- Full slots shown as closed
- Booking confirmation + WhatsApp message

**Optional (not in v1):** Advance payment

## Original plan (see code for actual names)
- `ListServices()`
- `ListStylists()`
- `GetAvailableSlots(date, serviceIds, staffId | null)`
- `CreateBooking(input) -> Booking`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `Slot { startsAt, available }`
- `BookingDraft { serviceIds, staffId | null, startsAt }`

## Rules and decisions
- At least one service, one date and one slot before the button enables.
- A slot is available only if the whole combined duration fits.
- The server re-checks availability atomically; a double booking returns `conflict`.
- Past slots today are disabled. Times use the salon time zone (Asia/Karachi).
- Price shown is informative; the server computes the charged price.

## Edge cases to test
- Slot taken while choosing
- Chosen stylist on leave
- No slots on a day
- Closing time overrun
- Double tap on submit

## Working notes
**Built:** Booking screen with slots, stylist choice, confirmation and WhatsApp share.
- Slot rules are in `core/domain/rules/scheduling.ts`.
- Automatic WhatsApp confirmation needs the server; today the user shares it.

Where these notes differ from the sections above, the notes and the code are correct.
