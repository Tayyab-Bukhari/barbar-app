import type { QueryClient } from '@tanstack/react-query';

import type { Repositories, Session } from '@/core';

/**
 * Refreshes queries when data changes. When the signed-in user changes, cached data is reset first
 * so one account never sees another's. Returns an unsubscribe function.
 */
export function syncQueryCache(repositories: Repositories, client: QueryClient): () => void {
  // Who the cache belongs to. Unknown until the first change; then taken from the session query,
  // which holds whoever the screens have been showing so far.
  let owner: string | null | undefined;

  return repositories.subscribe(() => {
    void repositories.auth.currentSession().then((session) => {
      const next = session?.userId ?? null;
      owner ??= client.getQueryData<Session | null>(['session'])?.userId ?? null;
      if (next !== owner) {
        owner = next;
        // Reset (not remove) so screens that stay mounted fetch again instead of going stale.
        void client.resetQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
      }
      return client.invalidateQueries();
    });
  });
}
