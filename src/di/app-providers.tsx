import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';

import { env } from '@/shared/config';
import { RepositoriesProvider } from '@/shared/di/repositories-context';
import { syncQueryCache } from '@/shared/lib/sync-query-cache';
import { ThemeProvider } from '@/shared/theme';

import { createRepositories } from './create-repositories';

export function AppProviders({ children }: { children: ReactNode }) {
  const [repositories] = useState(() => createRepositories(env.EXPO_PUBLIC_DATA_SOURCE));
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );

  useEffect(() => syncQueryCache(repositories, queryClient), [repositories, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <RepositoriesProvider repositories={repositories}>
        <ThemeProvider>{children}</ThemeProvider>
      </RepositoriesProvider>
    </QueryClientProvider>
  );
}
