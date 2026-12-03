# Feature: walk-in (screen 5/11, Walk-in Entry)

**Role:** Reception · **Blueprint:** page 8 · **Status:** built, uses the API

A customer arrives without booking: enter the number, pick services, hand out a token in about 10 seconds.

## Screen
- Header "Walk-in entry", subtitle "Customer aaya? 10 second mein line mein"
- Mobile input with "Purana customer ✓" badge on match
- Customer card with last visit
- Service chips, multi-select
- "Sabse jaldi free": stylist, chair, wait estimate
- Dark token card "#18 Token mil gaya"
- Gradient button "Line mein daalo"

## Blueprint requirements
- Find returning customer by mobile
- Choose services
- Auto-pick the earliest free stylist
- Token number
- Live queue link on WhatsApp

## Original plan (see code for actual names)
- `FindCustomerByPhone(phone)`
- `PickEarliestFreeStaff(queue, staff, now)`
- `AddWalkIn(input) -> { token }`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `WalkInDraft { phone, name?, serviceIds, staffId }`

## Rules and decisions
- Tokens are unique per salon per day and issued by the server.
- New customers need a name (the mockup shows only the returning case).
- Earliest-free selection is a pure, tested function; reception can override.
- The token card appears after the server confirms.

## Edge cases to test
- Unknown number
- Customer already in queue
- All stylists busy
- Submit retried after timeout (idempotency key)

## Working notes
**Built:** Walk-in entry with returning-customer lookup, earliest free stylist and token.
- The live queue link is not sent yet: only the token message (no public web address).

Where these notes differ from the sections above, the notes and the code are correct.
