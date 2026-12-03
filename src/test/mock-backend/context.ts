import { appError, err, type Role, type Session } from '@/core';

import { type Account, createSeed, type MockData } from './seed';

export interface SessionStorage {
  load(): Promise<string | null>;
  save(userId: string): Promise<void>;
  clear(): Promise<void>;
}

/** Shared state of the in-memory backend. */
export interface MockContext {
  readonly data: MockData;
  readonly now: () => Date;
  readonly storage: SessionStorage;
  currentUserId: string | null;
  nextId(prefix: string): string;
  emit(): void;
  subscribe(listener: () => void): () => void;
}

export function createMockContext(now: () => Date, storage: SessionStorage): MockContext {
  const listeners = new Set<() => void>();
  let sequence = 0;

  return {
    data: createSeed(now()),
    now,
    storage,
    currentUserId: null,
    nextId: (prefix) => `${prefix}-new-${(sequence += 1)}`,
    emit: () => listeners.forEach((listener) => listener()),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const currentAccount = (ctx: MockContext): Account | null =>
  ctx.data.accounts.find((a) => a.userId === ctx.currentUserId && a.active) ?? null;

export const toSession = (account: Account): Session => ({
  userId: account.userId,
  name: account.name,
  role: account.role,
  mustChangePassword: account.mustChangePassword,
  customerId: account.customerId,
  staffId: account.staffId,
});

/** The signed-in account if it may act in one of `roles`. Mirrors backend access rules. */
export function allowed(ctx: MockContext, ...roles: Role[]): Account | null {
  const account = currentAccount(ctx);
  if (!account || account.mustChangePassword || !roles.includes(account.role)) return null;
  return account;
}

/** For reads, which reject instead of returning a `Result`. */
export function requireRole(ctx: MockContext, ...roles: Role[]): Account {
  const account = allowed(ctx, ...roles);
  if (!account) throw appError('unauthorized', `Requires role: ${roles.join(', ')}`);
  return account;
}

export const denied = () => err(appError('unauthorized', 'Not allowed for this account'));
export const invalid = (message: string) => err(appError('validation', message));
export const conflict = (message: string) => err(appError('conflict', message));
export const missing = (message: string) => err(appError('not-found', message));
