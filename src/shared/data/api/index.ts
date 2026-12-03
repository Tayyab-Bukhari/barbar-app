import type { Repositories } from '@/core';

import { createTeamRepository, createSalonRepository } from './admin-repositories';
import { createAuthRepository } from './auth-repository';
import { createHttpClient, type HttpClientOptions } from './http';
import {
  createBillRepository,
  createBookingRepository,
  createCustomerRepository,
} from './operations-repositories';

export type { TokenStorage } from './http';

export type ApiOptions = Pick<HttpClientOptions, 'baseUrl' | 'storage' | 'fetchImpl'>;

/** The real backend: every call goes to the REST API in `server/`. */
export function createApiRepositories(options: ApiOptions): Repositories {
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const http = createHttpClient({ ...options, onSignedOut: notify });

  return {
    auth: createAuthRepository(http, notify),
    team: createTeamRepository(http, notify),
    salon: createSalonRepository(http, notify),
    bookings: createBookingRepository(http, notify),
    customers: createCustomerRepository(http, notify),
    bills: createBillRepository(http, notify),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
