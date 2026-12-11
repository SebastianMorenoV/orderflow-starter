import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { NewOrder, Order } from '@/domain';
import { queryKeys } from './query-client';
import { useRepositories } from './repositories-context';

export function useCreateOrder() {
  const { orders } = useRepositories();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (order: NewOrder) => orders.create(order),
    onSuccess: (created) => {
      client.setQueryData<Order[]>(queryKeys.orders, (prev) =>
        prev ? [...prev.filter((o) => o.id !== created.id), created] : [created],
      );
      client.setQueryData(queryKeys.order(created.id), created);
      void client.invalidateQueries({ queryKey: queryKeys.orders, exact: true });
    },
  });
}
