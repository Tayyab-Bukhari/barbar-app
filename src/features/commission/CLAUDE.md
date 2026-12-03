# Feature: commission (screen 10/11, Staff Commission)

**Role:** Owner (Malik) · **Blueprint:** page 13 · **Status:** built, uses the API

Each stylist's commission is calculated automatically, with no night-time register work.

## Screen
- Header "Staff ka commission"
- Segmented control Aaj | Is hafte | Mahina
- Rows: avatar, name, customers · work value, percent, commission (green)
- Dark "Total commission" bar
- Gradient button "Staff ko WhatsApp pe bhejo"

## Blueprint requirements
- Customers and work per stylist
- Commission percent and amount
- Day / week / month
- Send the statement on WhatsApp

**Optional (not in v1):** Staff attendance

## Original plan (see code for actual names)
- `GetCommissionReport(range)`
- `CalculateCommission(bills, staff)`
- `SendCommissionStatements(range)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `CommissionLine { staffId, customers, workTotal, percent, amount }`

## Rules and decisions
- Use percentOf from @/core. Blueprint check: 40% of Rs 14,600 = Rs 5,840.
- Snapshot the percent on each bill so changing a rate never rewrites history.
- Only paid bills count. The server result is authoritative.
- Base amount when discounts apply (before or after) is an open question.

## Edge cases to test
- Stylist with no work
- Rate changed mid-period
- Two stylists on one bill
- Week and month boundaries in Pakistan time

## Working notes
**Built:** Owner report (day, 7 days, 30 days) with share; stylist's own Kamai tab.
- Ranges are rolling days, not calendar week or month: confirm.
- Share opens WhatsApp once for the whole statement.

Where these notes differ from the sections above, the notes and the code are correct.
