import type { QueryClient } from '@tanstack/react-query';

import type { Repositories } from '@/core';

/**
 * Refreshes queries when data changes. When the signed-in user changes, cached data is removed
 * first so one account never sees another's. Returns an unsubscribe function.
 */
export function syncQueryCache(repositories: Repositories, client: QueryClient): () => void {
  let userId: string | null | undefined;

  return repositories.subscribe(() => {
    void repositories.auth.currentSession().then((session) => {
      const nextUserId = session?.userId ?? null;
      if (nextUserId !== userId) {
        userId = nextUserId;
        client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
      }
      return client.invalidateQueries();
    });
  });
}
