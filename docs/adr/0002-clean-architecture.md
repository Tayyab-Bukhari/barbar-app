# 0002. Feature-first Clean Architecture
Status: accepted (2026-11-30)

**Context:** 11 screens, 4 roles, backend undecided.
**Decision:** one module per screen with domain, data and presentation layers; shared rules in `core`;
boundaries enforced by ESLint; TanStack Query for server state. (Data layout refined by 0005.)
**Consequences:** more files per feature; backend can be swapped and rules tested without a device.
Closely related features may be merged later if the split costs more than it helps.
