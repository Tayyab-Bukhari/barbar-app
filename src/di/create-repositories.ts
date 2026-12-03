import type { Repositories } from '@/core';
import { env } from '@/shared/config';
import { createApiRepositories } from '@/shared/data/api';
import { secureTokenStorage } from '@/shared/data/secure-token-storage';

/** The app always talks to the real API. Tests use the fake in `src/test/mock-backend`. */
export function createRepositories(): Repositories {
  return createApiRepositories({ baseUrl: env.API_URL, storage: secureTokenStorage });
}
