# 0004. Admin portal: web first, same codebase
Status: accepted (2026-11-30), revisit if the portal grows large

**Context:** the owner manages team logins, services and payment accounts, mostly occasional typing
work, sometimes from a phone.

**Decision:** a responsive web portal built with Expo web inside this repo (`src/app/admin`). The
same screens open in the mobile app from Owner > Settings.

| Option | For | Against |
|--------|-----|---------|
| **Web in this codebase** | no install, big screen, instant updates, shared rules and theme, one team | less suited to heavy tables and reports |
| Separate web app (e.g. Next.js) | best web tooling, deployed apart from the app | second codebase, duplicated UI and types |
| App only | simplest | slow data entry, store review delays admin changes |

**Consequences:** deploy `npx expo export --platform web` to a host with single-page fallback. The
web build contains all app screens; access control is the backend's job. Move to a separate app if
reporting needs grow.
