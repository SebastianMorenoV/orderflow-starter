import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Order } from '@/domain';
import { queryKeys } from './query-client';
import { useRepositories } from './repositories-context';

/** Consulta GET /api/orders/{id}; usa el listado en caché como vista previa inmediata. */
export function useOrderDetail(id: number | null) {
  const { orders } = useRepositories();
  const client = useQueryClient();
  return useQuery<Order>({
    queryKey: queryKeys.order(id ?? 0),
    queryFn: ({ signal }) => orders.findById(id as number, signal),
    enabled: id !== null,
    placeholderData: () => client.getQueryData<Order[]>(queryKeys.orders)?.find((o) => o.id === id),
  });
}
