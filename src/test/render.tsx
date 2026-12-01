import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { type ReactElement, useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Repositories } from '@/core';
import { RepositoriesProvider } from '@/shared/di/repositories-context';
import { syncQueryCache } from '@/shared/lib/sync-query-cache';

import { now } from './fixtures';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/** Renders a screen against the mock backend, refreshing on writes like the real app. */
export async function renderScreen(ui: ReactElement, repositories: Repositories) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });

  function Refresh() {
    useEffect(() => syncQueryCache(repositories, client), []);
    return null;
  }

  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={client}>
        <RepositoriesProvider repositories={repositories} now={now}>
          <Refresh />
          {ui}
        </RepositoriesProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}
