# 0005. Shared repositories
Status: accepted (2026-11-30), refines 0002

**Context:** bookings, services, customers and bills are each used by many features, so a data layer
per feature would duplicate contracts and the backend.

**Decision:** contracts in `core`, implementations in `shared/data`, provided through React context.
Features keep screens and their own rules. No Zustand until client state needs it.

**Consequences:** less boilerplate; `core/domain/repositories.ts` must be split if it grows large.
