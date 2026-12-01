import {
  type AuthRepository,
  isPersonName,
  isStrongPassword,
  MINUTE_MS,
  normaliseEmail,
  ok,
  type PhoneNumber,
} from '@/core';
import { DEMO_OTP } from '@/shared/config/demo';

import {
  conflict,
  currentAccount,
  denied,
  invalid,
  type MockContext,
  missing,
  toSession,
} from './context';
import type { Account } from './seed';

const MAX_ATTEMPTS = 5;
const OTP_LIFETIME_MS = 5 * MINUTE_MS;
const LOCK_MS = 15 * MINUTE_MS;

interface Otp {
  expiresAt: number;
  attempts: number;
  signUpName: string | null;
}

export function createAuthRepository(ctx: MockContext): AuthRepository {
  const otps = new Map<PhoneNumber, Otp>();
  const failures = new Map<string, { count: number; lockedUntil: number }>();

  const startSession = async (account: Account) => {
    ctx.currentUserId = account.userId;
    await ctx.storage.save(account.userId);
    ctx.emit();
    return ok(toSession(account));
  };

  const sendOtp = (phone: PhoneNumber, signUpName: string | null) => {
    otps.set(phone, { expiresAt: ctx.now().getTime() + OTP_LIFETIME_MS, attempts: 0, signUpName });
    return ok(undefined);
  };

  const createCustomer = (name: string, phone: PhoneNumber): Account => {
    // A walk-in customer who signs up later keeps their history.
    let customer = ctx.data.customers.find((c) => c.phone === phone);
    if (!customer) {
      customer = { id: ctx.nextId('c'), name, phone, note: '' };
      ctx.data.customers.push(customer);
    }
    const account: Account = {
      userId: ctx.nextId('u'),
      name,
      role: 'customer',
      email: null,
      phone,
      password: null,
      mustChangePassword: false,
      active: true,
      customerId: customer.id,
      staffId: null,
    };
    ctx.data.accounts.push(account);
    return account;
  };

  return {
    async currentSession() {
      ctx.currentUserId ??= await ctx.storage.load();
      const account = currentAccount(ctx);
      return account ? toSession(account) : null;
    },

    async requestOtp(phone) {
      return sendOtp(phone, null);
    },

    async signUpCustomer({ name, phone }) {
      if (!isPersonName(name)) return invalid('Name is too short');
      return sendOtp(phone, name.trim());
    },

    async verifyOtp(phone, code) {
      const otp = otps.get(phone);
      if (!otp || otp.expiresAt < ctx.now().getTime() || otp.attempts >= MAX_ATTEMPTS) {
        return invalid('Code expired. Request a new one.');
      }
      if (code !== DEMO_OTP) {
        otp.attempts += 1;
        return invalid('Wrong code');
      }
      otps.delete(phone);

      const existing = ctx.data.accounts.find((a) => a.phone === phone && a.role === 'customer');
      if (existing) return existing.active ? startSession(existing) : denied();
      if (!otp.signUpName) return missing('No account for this number');
      return startSession(createCustomer(otp.signUpName, phone));
    },

    async signInTeam(email, password) {
      const key = normaliseEmail(email);
      const now = ctx.now().getTime();
      const failure = failures.get(key);
      if (failure && failure.lockedUntil > now) return conflict('Too many attempts');

      const account = ctx.data.accounts.find((a) => a.email === key && a.role !== 'customer');
      if (!account || !account.active || account.password !== password) {
        const count = (failure?.count ?? 0) + 1;
        const locked = count >= MAX_ATTEMPTS;
        failures.set(key, { count: locked ? 0 : count, lockedUntil: locked ? now + LOCK_MS : 0 });
        // One message for every cause, so emails cannot be probed.
        return denied();
      }
      failures.delete(key);
      return startSession(account);
    },

    async changePassword(newPassword) {
      const account = currentAccount(ctx);
      if (!account || account.role === 'customer') return denied();
      if (!isStrongPassword(newPassword)) return invalid('Weak password');
      if (newPassword === account.password) return invalid('Use a different password');
      account.password = newPassword;
      account.mustChangePassword = false;
      ctx.emit();
      return ok(toSession(account));
    },

    async signOut() {
      ctx.currentUserId = null;
      await ctx.storage.clear();
      ctx.emit();
    },
  };
}
