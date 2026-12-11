import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { applyOrderCriteria, DEFAULT_ORDER_CRITERIA, summarizeOrders, type OrderCriteria } from '@/domain';
import { queryKeys } from './query-client';
import { useRepositories } from './repositories-context';

export const ORDERS_POLL_MS = 20_000;

export function useOrders() {
  const { orders } = useRepositories();
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: ({ signal }) => orders.list(signal),
    refetchInterval: ORDERS_POLL_MS,
  });
}

/** Caso de uso "explorar pedidos": listado + criterios de filtro/orden + resumen. */
export function useOrderExplorer(initial: OrderCriteria = DEFAULT_ORDER_CRITERIA) {
  const query = useOrders();
  const [criteria, setCriteria] = useState<OrderCriteria>(initial);

  const all = query.data;
  const visible = useMemo(() => (all ? applyOrderCriteria(all, criteria) : []), [all, criteria]);
  const summary = useMemo(() => summarizeOrders(all ?? []), [all]);

  const updateCriteria = (patch: Partial<OrderCriteria>) => setCriteria((c) => ({ ...c, ...patch }));
  const resetCriteria = () => setCriteria(initial);
  const isFiltered = criteria.search.trim() !== '' || criteria.status !== 'ALL';

  return { ...query, orders: visible, summary, criteria, updateCriteria, resetCriteria, isFiltered };
}
