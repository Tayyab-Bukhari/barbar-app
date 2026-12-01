import type { Repositories } from '@/core';
import { createMockRepositories } from '@/shared/data/mock';
import { secureSessionStorage } from '@/shared/data/secure-session-storage';

export function createRepositories(source: 'mock' | 'supabase'): Repositories {
  if (source !== 'mock') {
    throw new Error(`Data source "${source}" is not implemented yet. Use "mock".`);
  }
  return createMockRepositories(undefined, secureSessionStorage);
}
