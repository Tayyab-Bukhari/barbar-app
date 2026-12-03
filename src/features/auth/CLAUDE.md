# Feature: auth (screen 11/11, Login)

**Role:** All roles · **Blueprint:** page 14 · **Status:** built, uses the API

Safe sign-in with mobile number and OTP. Each person sees only their own work.

## Screen
- App logo (scissors on brand gradient), name "Aapka Salon", subtitle "Login karein"
- Pakistani mobile number input
- 6-digit code field
- (Removed) role chips: the account decides the role
- Primary button "Login"
- Footnote "Har kisi ko sirf apna kaam dikhega"

## Blueprint requirements
- Mobile number + OTP
- Role: customer, reception, staff, owner
- Logout

## Original plan (see code for actual names)
- `RequestOtp(phone)`
- `VerifyOtp(phone, code) -> Session`
- `GetCurrentSession()`
- `Logout()`

## Feature model
Shared entities come from `@/core`. Feature-specific:
- `Session` and `TeamMember` are in `core/domain/entities.ts`

## Rules and decisions
- The server decides the role from the account (docs/10-security.md).
- Validate the phone with parsePakistaniMobile; show it masked after entry.
- Resend OTP after a cooldown; limit attempts; OTP expires.
- Session token goes in expo-secure-store, never AsyncStorage. Web needs its own secure storage decision.
- Logout clears the token and all cached server data.

## Edge cases to test
- Wrong or expired OTP
- No network
- Customer number or email used on the wrong login
- Team account disabled

## Working notes
**Built:** Customer sign-up and OTP login; separate team login with email and password; forced password change.
- Replaces the blueprint's role chips: there is no role picker.
- 6-digit code, 5 attempts, 5 minute expiry, 30 s resend.
- Team login locks an email for 15 minutes after 5 failures.
- Real SMS and invite emails need the backend.

Where these notes differ from the sections above, the notes and the code are correct.
