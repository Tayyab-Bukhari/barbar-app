import type { z } from 'zod';

import { appError } from '@/core';

/** Validates a server answer. A mismatch is reported as one clear error, never a half-built object. */
export function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw appError(
      'unknown',
      'The server sent an answer the app does not understand',
      result.error,
    );
  }
  return result.data;
}
