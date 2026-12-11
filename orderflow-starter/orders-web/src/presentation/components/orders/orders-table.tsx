import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import type { Order, OrderCriteria, OrderSortKey } from '@/domain';
import { Skeleton } from '@/presentation/components/ui/skeleton';
import { cn } from '@/presentation/lib/cn';
import { formatMoney, formatOrderId } from '@/presentation/lib/format';
import { StatusBadge } from './status-badge';

interface Props {
  orders: readonly Order[];
  criteria: OrderCriteria;
  onSort: (key: OrderSortKey) => void;
  onSelect: (id: number) => void;
  highlightId: number | null;
}

const COLUMNS: { key: OrderSortKey; label: string; align?: 'right'; className?: string }[] = [
  { key: 'id', label: 'Pedido', className: 'w-[84px] sm:w-[110px]' },
  { key: 'customerId', label: 'Cliente' },
  { key: 'status', label: 'Estado', className: 'w-[40px] sm:w-[140px]' },
  { key: 'total', label: 'Subtotal', align: 'right', className: 'w-[116px] sm:w-[150px]' },
];

export function OrdersTable({ orders, criteria, onSort, onSelect, highlightId }: Props) {
  return (
    <TableFrame criteria={criteria} onSort={onSort}>
      {orders.map((order) => (
        <tr
          key={order.id}
          onClick={() => onSelect(order.id)}
          className={cn(
            'group cursor-pointer border-b border-rule/70 transition-colors last:border-b-0 hover:bg-paper',
            order.id === highlightId && 'animate-row-flash',
          )}
        >
          <td className="py-3 pl-4 pr-3 sm:pl-5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(order.id);
              }}
              className="font-mono text-[13px] font-medium text-ink underline-offset-4 hover:underline"
              aria-label={`Ver detalle del pedido ${order.id}`}
            >
              {formatOrderId(order.id)}
            </button>
          </td>
          <td className="max-w-0 truncate px-3 py-3 text-[14px] text-ink" title={order.customerId}>
            {order.customerId}
          </td>
          <td className="px-3 py-3">
            <StatusBadge status={order.status} compactOnMobile />
          </td>
          <td className="py-3 pl-3 pr-4 text-right font-mono text-[14px] tabular text-ink sm:pr-5">
            <span className="inline-flex items-center gap-2">
              {formatMoney(order.totalCents)}
              <ChevronRight aria-hidden className="size-3.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
            </span>
          </td>
        </tr>
      ))}
    </TableFrame>
  );
}

export function OrdersTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Cargando pedidos">
      <TableFrame>
        {Array.from({ length: rows }, (_, i) => (
          <tr key={i} className="border-b border-rule/70 last:border-b-0">
            <td className="py-3.5 pl-4 pr-3 sm:pl-5">
              <Skeleton className="h-4 w-14" />
            </td>
            <td className="px-3 py-3.5">
              <Skeleton className="h-4" />
            </td>
            <td className="px-3 py-3.5">
              <Skeleton className="h-4 w-20" />
            </td>
            <td className="py-3.5 pl-3 pr-4 sm:pr-5">
              <Skeleton className="ml-auto h-4 w-20" />
            </td>
          </tr>
        ))}
      </TableFrame>
    </div>
  );
}

function TableFrame({
  criteria,
  onSort,
  children,
}: {
  criteria?: OrderCriteria;
  onSort?: (key: OrderSortKey) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse sm:min-w-[520px]">
        <caption className="sr-only">Pedidos registrados en orders-api. Selecciona una fila para ver el detalle.</caption>
        <thead>
          <tr className="border-b border-rule bg-paper/60">
            {COLUMNS.map((col, i) => {
              const active = criteria?.sortKey === col.key;
              const dir = criteria?.sortDirection;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={cn(
                    'py-2 font-normal',
                    i === 0 ? 'pl-4 pr-3 sm:pl-5' : i === COLUMNS.length - 1 ? 'pl-3 pr-4 sm:pr-5' : 'px-3',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.className,
                  )}
                >
                  {onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={cn('eyebrow inline-flex items-center gap-1 hover:text-ink', active && 'text-ink')}
                    >
                      <span className={cn(col.key === 'status' && 'sr-only sm:not-sr-only')}>{col.label}</span>
                      {active ? (
                        dir === 'asc' ? (
                          <ArrowUp aria-hidden className="size-3" />
                        ) : (
                          <ArrowDown aria-hidden className="size-3" />
                        )
                      ) : (
                        <ArrowDown aria-hidden className="size-3 opacity-0" />
                      )}
                    </button>
                  ) : (
                    <span className="eyebrow">{col.label}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
