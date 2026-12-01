# Product overview

Source: the PWS Coding salon app blueprint, `Salon_App_Blueprint_PWS_Coding.pdf` (16 pages). It is
third-party material and is not included in this repository.

## Decisions that change the blueprint (2026-11-30)
| Blueprint | This product |
|-----------|--------------|
| Role picker at login | Customers sign up with mobile + code; team signs in with an email added in the admin portal |
| UPI | Cash, JazzCash and Easypaisa merchant accounts |
| Rupee sign, +91, India time | Rs (PKR), +92, Pakistan time |
| Hinglish copy | Roman Urdu |
| No admin screens | Admin portal for team, services and salon settings |
| Gradient button, white on light pink | Darker gradient, larger bold label |

## Problems
1. **Waiting:** "bas 2 log aur" guesses make customers leave.
2. **Staff accounts:** commission is worked out by hand from a register.
3. **Lost customers:** nobody reminds them to return.

## Customer journey
Book a slot from home -> watch the live queue and arrive on time -> stylist sees history and notes ->
pay by cash or UPI, receipt on WhatsApp -> reminder after 30 days.

## Screens
| # | Screen | Role | Feature | Page |
|---|--------|------|---------|------|
| 1 | Slot Booking | Customer | booking | 4 |
| 2 | Live Queue | Customer | queue | 5 |
| 3 | Reminder | Customer | reminders | 6 |
| 4 | Aaj ki Bookings | Reception | front-desk | 7 |
| 5 | Walk-in Entry | Reception | walk-in | 8 |
| 6 | Billing | Reception | billing | 9 |
| 7 | Aaj ke Customers | Staff | staff-day | 10 |
| 8 | Customer History | Staff | customer-history | 11 |
| 9 | Roz ki Kamai | Owner | earnings | 12 |
| 10 | Staff Commission | Owner | commission | 13 |
| 11 | Login | All | auth | 14 |

## Optional extensions (not in v1)
Advance / online payment, packages or wallet, festival offers, before/after photos, monthly report,
attendance, multiple branches, Hindi and English. Keep `salonId` on all data so branches stay possible.

## Language
UI copy is Roman Urdu. Code, comments and docs are English. `Malik` is `owner` in code.

## Rollout (blueprint page 15)
Discovery -> setup (services, rates, staff, commission) -> in-salon testing -> training -> go live.
