import { z } from 'zod';

const schema = z.object({
  EXPO_PUBLIC_DATA_SOURCE: z.enum(['mock', 'supabase']).default('mock'),
});

/** Expo inlines only statically referenced `process.env.EXPO_PUBLIC_*` names. */
export const env = schema.parse({
  EXPO_PUBLIC_DATA_SOURCE: process.env.EXPO_PUBLIC_DATA_SOURCE,
});
