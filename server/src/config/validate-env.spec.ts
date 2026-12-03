import { describe, expect, it } from 'vitest';

import { validateEnv } from './validate-env.js';

const valid = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a'.repeat(32) };

describe('validateEnv', () => {
  it('accepts complete settings', () => {
    expect(validateEnv(valid)).toBe(valid);
  });

  it('names every missing setting and points to the fix', () => {
    expect(() => validateEnv({})).toThrow(
      /DATABASE_URL, JWT_SECRET.*\.env\.example/,
    );
    expect(() => validateEnv({ ...valid, JWT_SECRET: '  ' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('rejects a short secret', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'short' })).toThrow(
      /at least 32/,
    );
  });

  it('accepts a 6-digit development code and rejects anything else', () => {
    expect(validateEnv({ ...valid, DEV_OTP_CODE: '123456' })).toBeTruthy();
    expect(validateEnv({ ...valid, DEV_OTP_CODE: '' })).toBeTruthy();
    expect(() => validateEnv({ ...valid, DEV_OTP_CODE: '12' })).toThrow(
      /6 digits/,
    );
  });

  it('refuses to run in production until a real SMS sender exists', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow(
      /No SMS provider/,
    );
    expect(() =>
      validateEnv({ ...valid, NODE_ENV: 'production', DEV_OTP_CODE: '123456' }),
    ).toThrow(/must not be set in production/);
  });
});
