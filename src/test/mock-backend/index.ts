import type { Repositories } from '@/core';

import { createSalonRepository, createTeamRepository } from './admin-repositories';
import { createAuthRepository } from './auth-repository';
import { createMockContext, type SessionStorage } from './context';
import {
  createBillRepository,
  createBookingRepository,
  createCustomerRepository,
} from './operations-repositories';

export { DEMO_OTP, DEMO_PASSWORD } from './demo';
export type { SessionStorage } from './context';

export const createMemoryStorage = (): SessionStorage => {
  let value: string | null = null;
  return {
    load: async () => value,
    save: async (userId) => {
      value = userId;
    },
    clear: async () => {
      value = null;
    },
  };
};

/** In-memory backend for development and tests. Data resets when the app reloads. */
export function createMockRepositories(
  now: () => Date = () => new Date(),
  storage: SessionStorage = createMemoryStorage(),
): Repositories {
  const ctx = createMockContext(now, storage);

  return {
    auth: createAuthRepository(ctx),
    team: createTeamRepository(ctx),
    salon: createSalonRepository(ctx),
    bookings: createBookingRepository(ctx),
    customers: createCustomerRepository(ctx),
    bills: createBillRepository(ctx),
    subscribe: ctx.subscribe,
  };
}
