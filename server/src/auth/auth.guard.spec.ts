import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';

import { AuthGuard } from './auth.guard.js';

const jwt = new JwtService({ secret: 'test-secret-test-secret-test-secret' });
const user = {
  id: 'u1',
  salonId: 's1',
  name: 'N',
  role: 'reception',
  active: true,
  mustChangePassword: false,
  customer: null,
  staff: null,
};

type Meta = { public?: boolean; roles?: string[]; allowTemporary?: boolean };

function context(headers: Record<string, string>) {
  const request: { headers: Record<string, string>; user?: unknown } = {
    headers,
  };
  return {
    request,
    context: {
      getHandler: () => 'handler',
      getClass: () => 'class',
      switchToHttp: () => ({ getRequest: () => request }),
    } as never,
  };
}

function guard(account: typeof user | null, meta: Meta) {
  const reflector = {
    getAllAndOverride: (key: keyof Meta) => meta[key],
  } as unknown as Reflector;
  return new AuthGuard(reflector, jwt, {
    user: { findUnique: async () => account },
  } as never);
}

const bearer = async (sub = 'u1') => ({
  authorization: `Bearer ${await jwt.signAsync({ sub })}`,
});

describe('AuthGuard', () => {
  it('lets public routes through without a token', async () => {
    const { context: ctx } = context({});
    await expect(guard(null, { public: true }).canActivate(ctx)).resolves.toBe(
      true,
    );
  });

  it.each([
    {},
    { authorization: 'Basic abc' },
    { authorization: 'Bearer not-a-token' },
  ])('refuses a missing or bad token %j', async (headers) => {
    const { context: ctx } = context(headers);
    await expect(guard(user, {}).canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses a deactivated or deleted user even with a valid token', async () => {
    const { context: ctx } = context(await bearer());
    await expect(
      guard({ ...user, active: false }, {}).canActivate(ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(guard(null, {}).canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('attaches the user and checks the role', async () => {
    const ok = context(await bearer());
    await expect(
      guard(user, { roles: ['reception', 'owner'] }).canActivate(ok.context),
    ).resolves.toBe(true);
    expect(ok.request.user).toMatchObject({
      id: 'u1',
      role: 'reception',
      customerId: null,
    });

    const wrong = context(await bearer());
    await expect(
      guard(user, { roles: ['owner'] }).canActivate(wrong.context),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('blocks every route except the allowed ones until a temporary password is changed', async () => {
    const temporary = { ...user, mustChangePassword: true };
    const blocked = context(await bearer());
    await expect(
      guard(temporary, {}).canActivate(blocked.context),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const allowed = context(await bearer());
    await expect(
      guard(temporary, { allowTemporary: true }).canActivate(allowed.context),
    ).resolves.toBe(true);
  });
});
