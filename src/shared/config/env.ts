import { z } from 'zod';

const schema = z.object({
  EXPO_PUBLIC_API_URL: z.url().default('http://localhost:3000/api/v1'),
});

/** Expo inlines only statically referenced `process.env.EXPO_PUBLIC_*` names. */
const parsed = schema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL || undefined,
});

const isLocal = /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+)(:\d+)?\//.test(
  `${parsed.EXPO_PUBLIC_API_URL}/`,
);
if (
  process.env.NODE_ENV === 'production' &&
  !parsed.EXPO_PUBLIC_API_URL.startsWith('https://') &&
  !isLocal
) {
  throw new Error('EXPO_PUBLIC_API_URL must use https:// in production builds.');
}

export const env = { API_URL: parsed.EXPO_PUBLIC_API_URL.replace(/\/+$/, '') };
