import type { Cents } from './money';
import { ORDER_STATUSES, type Order, type OrderStatus } from './order';

export type StatusFilter = OrderStatus | 'ALL';
export type OrderSortKey = 'id' | 'customerId' | 'total' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface OrderCriteria {
  readonly search: string;
  readonly status: StatusFilter;
  readonly sortKey: OrderSortKey;
  readonly sortDirection: SortDirection;
}

export const DEFAULT_ORDER_CRITERIA: OrderCriteria = {
  search: '',
  status: 'ALL',
  sortKey: 'id',
  sortDirection: 'desc',
};

function matchesSearch(order: Order, search: string): boolean {
  const term = search.trim().toLowerCase().replace(/^#/, '');
  if (!term) return true;
  return String(order.id).includes(term) || order.customerId.toLowerCase().includes(term);
}

const comparators: Record<OrderSortKey, (a: Order, b: Order) => number> = {
  id: (a, b) => a.id - b.id,
  customerId: (a, b) => a.customerId.localeCompare(b.customerId, 'es', { sensitivity: 'base' }) || a.id - b.id,
  total: (a, b) => a.totalCents - b.totalCents || a.id - b.id,
  status: (a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status) || a.id - b.id,
};

export function applyOrderCriteria(orders: readonly Order[], criteria: OrderCriteria): Order[] {
  const factor = criteria.sortDirection === 'asc' ? 1 : -1;
  const compare = comparators[criteria.sortKey];
  return orders
    .filter((o) => (criteria.status === 'ALL' || o.status === criteria.status) && matchesSearch(o, criteria.search))
    .sort((a, b) => compare(a, b) * factor);
}

export interface OrderSummary {
  readonly count: number;
  readonly byStatus: Readonly<Record<OrderStatus, number>>;
  readonly grossCents: Cents;
  readonly averageCents: Cents;
  readonly uniqueCustomers: number;
}

export function summarizeOrders(orders: readonly Order[]): OrderSummary {
  const byStatus: Record<OrderStatus, number> = { CREATED: 0, CONFIRMED: 0, CANCELLED: 0 };
  let grossCents = 0;
  const customers = new Set<string>();
  for (const o of orders) {
    byStatus[o.status] += 1;
    customers.add(o.customerId.trim().toLowerCase());
    if (o.status !== 'CANCELLED') grossCents += o.totalCents;
  }
  const active = orders.length - byStatus.CANCELLED;
  return {
    count: orders.length,
    byStatus,
    grossCents,
    averageCents: active > 0 ? Math.round(grossCents / active) : 0,
    uniqueCustomers: customers.size,
  };
}
