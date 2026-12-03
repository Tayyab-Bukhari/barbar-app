# Feature: customer-history (screen 8/11, Customer History)

**Role:** Staff · **Blueprint:** page 11 · **Status:** built, uses the API

When the customer came, what was done, by whom, with notes, so "same as last time" is remembered.

## Screen
- Header "Customer history", subtitle "Kaun, kab aaya, kya karwaya"
- Profile card: visits count, "har ~30 din", favourite stylist badge
- Yellow NOTE card
- VISITS list: date block, services, stylist, amount

## Blueprint requirements
- All visits
- Service, stylist, amount
- Notes: cut style, colour number
- How often they visit

**Optional (not in v1):** Before / after photo

## Original plan (see code for actual names)
- `GetCustomerHistory(customerId, page)`
- `ComputeVisitInterval(visits)`
- `FindFavouriteStaff(visits)`
- `SaveCustomerNote(customerId, text)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `Visit { id, date, serviceNames[], staffId, amount }`
- `CustomerNote { text, updatedAt, updatedBy }`

## Rules and decisions
- Newest first; paginate.
- Interval = median days between visits; hide with fewer than 2 visits.
- Favourite = most visits; ties go to the most recent.
- Photos need explicit consent and private storage.

## Edge cases to test
- No visits
- One visit
- Stylist who has left
- Two people editing a note

## Working notes
**Built:** Searchable customer list, history, favourite stylist, interval and editable note.
- `CustomerBrowser` is also used by the owner Customers tab.

Where these notes differ from the sections above, the notes and the code are correct.
