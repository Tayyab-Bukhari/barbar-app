import { z } from 'zod';

import type { AuthRepository, Session } from '@/core';

import { attempt, type HttpClient, isAppError } from './http';
import { parse } from './parse';
import { authResponseSchema, sessionSchema } from './schemas';

export function createAuthRepository(http: HttpClient, notify: () => void): AuthRepository {
  /** Keeps the new tokens and tells screens that who is signed in may have changed. */
  async function open(payload: unknown): Promise<Session> {
    const { accessToken, refreshToken, session } = parse(authResponseSchema, payload);
    await http.setTokens({ accessToken, refreshToken });
    notify();
    return session;
  }

  const post = (path: string, body: object) => http.request('POST', path, { body, auth: false });

  return {
    async currentSession() {
      if (!(await http.hasCredentials())) return null;
      try {
        return parse(sessionSchema, await http.request('GET', '/auth/me'));
      } catch (error) {
        // Expired or revoked: show the login screen. Network problems still surface as errors.
        if (isAppError(error) && error.code === 'unauthorized') return null;
        throw error;
      }
    },

    requestOtp: (phone) =>
      attempt(async () => {
        parse(z.object({ sent: z.boolean() }), await post('/auth/customer/otp', { phone }));
      }),

    signUpCustomer: ({ name, phone }) =>
      attempt(async () => {
        parse(
          z.object({ sent: z.boolean() }),
          await post('/auth/customer/signup', { name, phone }),
        );
      }),

    verifyOtp: (phone, code) =>
      attempt(async () => open(await post('/auth/customer/verify', { phone, code }))),

    signInTeam: (email, password) =>
      attempt(async () => open(await post('/auth/team/login', { email, password }))),

    changePassword: (newPassword) =>
      attempt(async () =>
        open(await http.request('POST', '/auth/password', { body: { newPassword } })),
      ),

    async signOut() {
      const refreshToken = await http.refreshToken();
      if (refreshToken) {
        // Best effort: the device is signed out even if the server cannot be reached.
        await post('/auth/logout', { refreshToken }).catch(() => undefined);
      }
      await http.clearTokens();
      notify();
    },
  };
}
