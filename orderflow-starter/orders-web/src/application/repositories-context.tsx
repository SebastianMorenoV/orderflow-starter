import { createContext, useContext, type ReactNode } from 'react';
import type { Repositories } from '@/domain';

const RepositoriesContext = createContext<Repositories | null>(null);

/** Punto de inyección: el composition root (main.tsx) decide qué adaptadores usar. */
export function RepositoriesProvider({ repositories, children }: { repositories: Repositories; children: ReactNode }) {
  return <RepositoriesContext.Provider value={repositories}>{children}</RepositoriesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRepositories(): Repositories {
  const ctx = useContext(RepositoriesContext);
  if (!ctx) throw new Error('useRepositories debe usarse dentro de <RepositoriesProvider>');
  return ctx;
}
