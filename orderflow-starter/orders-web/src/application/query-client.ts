import { QueryClient } from '@tanstack/react-query';
import { OrderFlowError } from '@/domain';

/** No reintenta errores de negocio (404 / 400): solo fallas transitorias. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        retry: (failureCount, error) => {
          if (error instanceof OrderFlowError && (error.kind === 'NOT_FOUND' || error.kind === 'REJECTED')) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

export const queryKeys = {
  health: ['health'] as const,
  orders: ['orders'] as const,
  order: (id: number) => ['orders', id] as const,
};
