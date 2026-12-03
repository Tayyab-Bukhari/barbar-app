# Feature: reminders (screen 3/11, Reminder)

**Role:** Customer · **Blueprint:** page 6 · **Status:** built, uses the API

Remind the customer when a service is due again and let them rebook in one tap.

## Screen
- Header "Reminder", subtitle "Haircut ka time? App khud yaad dilaayega"
- Notification preview card ("Amit ji, haircut ko 30 din ho gaye")
- Days-since ring (30 DIN) with last visit: date, services, stylist, amount
- "Jaldi slot": 3 quick slot chips
- Checks: same stylist, same cut note
- Gradient button "Ek tap mein book karo"

## Blueprint requirements
- Reminder interval per service (for example 30 days)
- Last service and stylist
- One-tap rebooking of the same setup
- WhatsApp message

**Optional (not in v1):** Birthday / festival offer message

## Original plan (see code for actual names)
- `GetDueReminder(customerId, today)`
- `GetQuickSlots(staffId, serviceIds)`
- `RebookFromVisit(visitId, slot)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `Reminder { lastVisit, dueOn, daysSince, preferredStaffId }`

## Rules and decisions
- dueOn = last visit date + service.reminderAfterDays (calendar days, salon time zone).
- Sending is a server schedule; the app only displays state.
- No reminder if a future booking already exists. Respect opt-out.
- Rebooking reuses the booking feature through its public API.

## Edge cases to test
- No past visit
- Preferred stylist left or unavailable
- Price changed since last visit
- Service discontinued

## Working notes
**Built:** Customer Home: next booking, otherwise the due reminder with one-tap rebooking.
- Due after the longest interval among the last visit's services.
- Scheduled WhatsApp reminders and opt-out need the server.

Where these notes differ from the sections above, the notes and the code are correct.
