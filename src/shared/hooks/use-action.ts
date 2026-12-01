import { useRef, useState } from 'react';

import { appError, type AppError, type Result } from '@/core';

/** Runs a write operation, exposing pending and error state and ignoring double taps. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const running = useRef(false);

  async function run<T>(action: () => Promise<Result<T>>, onSuccess?: (value: T) => void) {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await action();
      if (result.ok) onSuccess?.(result.value);
      else setError(result.error);
    } catch (cause) {
      setError(appError('unknown', 'Unexpected failure', cause));
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return { run, pending, error, clearError: () => setError(null) };
}
