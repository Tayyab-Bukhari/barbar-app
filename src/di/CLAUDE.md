# Composition root
- `create-repositories.ts` picks the implementation from `EXPO_PUBLIC_DATA_SOURCE` (only `mock` today).
- `app-providers.tsx` provides repositories, query client and theme, and keeps the cache in sync.
- Only `src/app` imports from here.
