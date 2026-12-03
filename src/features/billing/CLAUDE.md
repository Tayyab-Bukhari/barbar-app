# Feature: billing (screen 6/11, Billing)

**Role:** Reception · **Blueprint:** page 9 · **Status:** built, uses the API

One-tap bill. Cash or wallet, receipt sent to the customer on WhatsApp.

## Screen
- Header "Billing", customer card, line items, extra services, dark total card
- Segmented control Cash | JazzCash | Easypaisa
- Wallets: merchant till ID, transaction ID field, "confirm the money arrived" warning
- Save payment button, then receipt share

## Blueprint requirements
- Services and rates filled automatically
- Total
- Cash / wallet
- wallet QR
- Receipt on WhatsApp

**Optional (not in v1):** Package / membership discount

## Original plan (see code for actual names)
- `BuildBill(bookingId)`
- `CreateUpiPaymentRequest(bill)`
- `RecordPayment(billId, method)`
- `SendReceipt(billId)`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `Bill { id, bookingId, lines: { serviceId, name, price }[], total, method, paidAt | null }`

## Rules and decisions
- All amounts are Paisa; total = sum(lines).
- Extra services can be added at billing (mockup adds Hair wash Rs 80).
- Prices are snapshotted on the bill; later rate changes do not alter it.
- A static wallet QR does not prove payment. Mark paid by receptionist confirmation or a gateway webhook, never by the QR screen.
- A paid bill is immutable and cannot be paid twice.
- Receipt failure does not undo payment; allow resend.

## Edge cases to test
- Payment fails or is abandoned
- Wrong method recorded (needs audited correction)
- Offline at payment time

## Working notes
**Built:** Billing with extras, Cash / JazzCash / Easypaisa, merchant till and receipt share.
- Wallet payments are confirmed manually: reception enters the transaction ID (TID).
- A TID cannot be reused; a booking cannot be paid twice.
- No QR image: add the merchant's official QR when available.
- If the owner has not saved a till ID for the chosen wallet, a notice says where to add it.
- No correction or refund flow yet.

Where these notes differ from the sections above, the notes and the code are correct.
