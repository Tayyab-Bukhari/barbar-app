import { createContext, type ReactNode, useContext, useMemo } from 'react';

import type { Repositories } from '@/core';

interface Dependencies {
  readonly repositories: Repositories;
  readonly now: () => Date;
}

const DependenciesContext = createContext<Dependencies | null>(null);

export function RepositoriesProvider({
  repositories,
  now = () => new Date(),
  children,
}: {
  repositories: Repositories;
  now?: () => Date;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ repositories, now }), [repositories, now]);
  return <DependenciesContext.Provider value={value}>{children}</DependenciesContext.Provider>;
}

export function useDependencies(): Dependencies {
  const value = useContext(DependenciesContext);
  if (!value) throw new Error('RepositoriesProvider is missing');
  return value;
}

export const useRepositories = (): Repositories => useDependencies().repositories;
export const useNow = (): (() => Date) => useDependencies().now;
