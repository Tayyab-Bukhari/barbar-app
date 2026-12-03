# Feature: queue (screen 2/11, Live Queue)

**Role:** Customer · **Blueprint:** page 5 · **Status:** built, uses the API

See from home how many people are ahead and how long it will take, ending the "bas 2 log aur" guess.

## Screen
- Header "Live queue", subtitle "Ghar se dekho, sahi time pe aao"
- Gradient hero: "Aapse pehle N log", ETA ring "~25 min", "Aapka token #17 · services"
- "Abhi chal raha": one card per busy chair (stylist, chair, token, service, progress bar)
- Token list with status pills: "Chal raha", "Aapka number" (highlighted row), "Line mein"
- Footer note "1 log bachega tab WhatsApp karenge"

## Blueprint requirements
- People ahead of you
- Approximate wait
- What each chair is doing now
- Your token number
- WhatsApp alert when 1 person is left

## Original plan (see code for actual names)
- `WatchQueue(salonId) (live subscription)`
- `GetMyQueuePosition(queue, customerId)`
- `EstimateWait(queue, token)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `QueueEntry { token, displayName, serviceIds, status, chair | null, startedAt | null }`

## Rules and decisions
- "People ahead" counts in-service plus waiting entries before your token (mockup: #15 and #16 ahead of #17 = 2).
- Other customers appear as first name + initial only. Never send their phone or full name to this client.
- Wait estimate is a pure domain function over durations, elapsed time and number of chairs; label it approximate.
- The "1 left" alert is sent once, by the server.
- Show last-updated state when the live connection drops.

## Edge cases to test
- Not in queue today
- Your turn now
- Queue order changes (no-show, walk-in)
- Service overruns its duration
- Salon closed

## Working notes
**Built:** Live queue with position, wait estimate, chairs and masked names.
- Wait counts only work ahead for your stylist.
- Refreshes on data change and every 30 s.
- The 1-person-left alert needs the server.

Where these notes differ from the sections above, the notes and the code are correct.
