# Composition root
- `create-repositories.ts` builds the API repositories from `EXPO_PUBLIC_API_URL` (see `shared/config/env.ts`).
- `app-providers.tsx` provides repositories, query client and theme, and keeps the cache in sync.
- Only `src/app` imports from here.
