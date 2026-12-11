import { useQuery } from '@tanstack/react-query';
import { isOperational } from '@/domain';
import { queryKeys } from './query-client';
import { useRepositories } from './repositories-context';

export const HEALTH_POLL_MS = 10_000;

/** Sondea /actuator/health periódicamente. */
export function useServiceHealth() {
  const { health } = useRepositories();
  const query = useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => health.check(signal),
    refetchInterval: HEALTH_POLL_MS,
    refetchIntervalInBackground: false,
    staleTime: 0,
    retry: false,
  });
  return { ...query, operational: isOperational(query.data) };
}
