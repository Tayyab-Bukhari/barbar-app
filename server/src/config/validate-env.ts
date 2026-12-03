const REQUIRED = ['DATABASE_URL', 'JWT_SECRET'] as const;
const MIN_SECRET_LENGTH = 32;

/** Stops the server at startup with a clear message instead of failing deep inside a module. */
export function validateEnv(
  env: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED.filter(
    (key) => typeof env[key] !== 'string' || !env[key].trim(),
  );
  if (missing.length > 0) {
    throw new Error(
      `Missing settings: ${missing.join(', ')}. Copy server/.env.example to server/.env and fill it in ` +
        '(see docs/12-api-setup.md, step 5).',
    );
  }
  if (String(env.JWT_SECRET).length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters. Generate one with: openssl rand -base64 48`,
    );
  }
  const devCode = typeof env.DEV_OTP_CODE === 'string' ? env.DEV_OTP_CODE : '';
  if (devCode !== '' && !/^\d{6}$/.test(devCode)) {
    throw new Error('DEV_OTP_CODE must be exactly 6 digits, or empty.');
  }
  if (env.NODE_ENV === 'production') {
    if (devCode) throw new Error('DEV_OTP_CODE must not be set in production.');
    // The console sender prints codes in the log and sends nothing.
    throw new Error(
      'No SMS provider is configured: implement OtpSender (server/src/auth/otp-sender.ts) before running in production.',
    );
  }
  return env;
}
