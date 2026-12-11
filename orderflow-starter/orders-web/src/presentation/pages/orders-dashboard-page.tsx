import { Inbox, PlugZap, RotateCw, SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOrderExplorer } from '@/application';
import type { OrderSortKey } from '@/domain';
import { NewOrderForm } from '@/presentation/components/orders/new-order-form';
import { OrderDetailSheet } from '@/presentation/components/orders/order-detail-sheet';
import { OrderSummary } from '@/presentation/components/orders/order-summary';
import { OrderToolbar } from '@/presentation/components/orders/order-toolbar';
import { OrdersTable, OrdersTableSkeleton } from '@/presentation/components/orders/orders-table';
import { Button } from '@/presentation/components/ui/button';
import { StatePanel } from '@/presentation/components/ui/state-panel';
import { cn } from '@/presentation/lib/cn';
import { describeError } from '@/presentation/lib/error-copy';
import { formatRelative } from '@/presentation/lib/format';
import { useNow } from '@/presentation/lib/use-now';

export function OrdersDashboardPage() {
  const explorer = useOrderExplorer();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const now = useNow(5_000);

  useEffect(() => {
    if (highlightId === null) return;
    const t = window.setTimeout(() => setHighlightId(null), 2_600);
    return () => window.clearTimeout(t);
  }, [highlightId]);

  const handleSort = (key: OrderSortKey) => {
    const { sortKey, sortDirection } = explorer.criteria;
    explorer.updateCriteria({
      sortKey: key,
      sortDirection: sortKey === key ? (sortDirection === 'asc' ? 'desc' : 'asc') : key === 'customerId' ? 'asc' : 'desc',
    });
  };

  const hasData = explorer.data !== undefined;
  const total = explorer.data?.length ?? 0;
  const error = explorer.error ? describeError(explorer.error) : null;

  return (
    <>
      <OrderSummary summary={explorer.summary} loading={explorer.isPending} unavailable={!hasData && explorer.isError} />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="ledger-title" className="min-w-0 rounded-[3px] border border-rule bg-surface">
          <header className="flex items-end justify-between gap-4 px-4 pb-3 pt-4 sm:px-5">
            <div>
              <p className="eyebrow">GET /api/orders</p>
              <h2 id="ledger-title" className="mt-1 font-display text-[30px] leading-none">
                Libro de pedidos
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {explorer.dataUpdatedAt > 0 && (
                <span className="hidden font-mono text-[11px] text-ink-3 sm:inline" aria-live="polite">
                  {explorer.isFetching ? 'sincronizando…' : `actualizado ${formatRelative(new Date(explorer.dataUpdatedAt), now)}`}
                </span>
              )}
              <Button size="sm" variant="ghost" onClick={() => void explorer.refetch()} disabled={explorer.isFetching} aria-label="Actualizar listado">
                <RotateCw className={cn('size-3.5', explorer.isFetching && 'animate-spin')} aria-hidden />
                <span className="hidden sm:inline">Actualizar</span>
              </Button>
            </div>
          </header>

          <OrderToolbar
            criteria={explorer.criteria}
            summary={explorer.summary}
            onCriteriaChange={explorer.updateCriteria}
            onOpenById={setSelectedId}
          />

          {error && hasData && (
            <p role="alert" className="flex items-center gap-2 border-b border-rule bg-caution-wash px-5 py-2 text-[13px] text-caution">
              <PlugZap aria-hidden className="size-3.5" />
              {error.title}. Mostrando la última copia sincronizada.
            </p>
          )}

          {explorer.isPending ? (
            <OrdersTableSkeleton />
          ) : !hasData && error ? (
            <StatePanel
              icon={PlugZap}
              tone="danger"
              role="alert"
              title={error.title}
              action={
                <Button size="sm" onClick={() => void explorer.refetch()} disabled={explorer.isFetching}>
                  <RotateCw className={cn('size-3.5', explorer.isFetching && 'animate-spin')} aria-hidden />
                  Reintentar
                </Button>
              }
            >
              <p>{error.detail}</p>
              {error.offline && (
                <p className="mt-3">
                  Levántalo con <code className="whitespace-nowrap rounded-[2px] bg-sunken px-1.5 py-0.5 font-mono text-[12px] text-ink">mvn -pl orders-api spring-boot:run</code>{' '}
                  o <code className="whitespace-nowrap rounded-[2px] bg-sunken px-1.5 py-0.5 font-mono text-[12px] text-ink">docker compose up</code>.
                </p>
              )}
            </StatePanel>
          ) : total === 0 ? (
            <StatePanel icon={Inbox} title="Aún no hay pedidos">
              <p>
                orders-api está en línea pero su registro está vacío. Captura el primero en <span className="font-medium text-ink">Nuevo pedido</span>.
              </p>
            </StatePanel>
          ) : explorer.orders.length === 0 ? (
            <StatePanel
              icon={SearchX}
              title="Sin coincidencias"
              action={
                <Button size="sm" onClick={explorer.resetCriteria}>
                  Limpiar filtros
                </Button>
              }
            >
              <p>Ningún pedido coincide con los filtros actuales. ¿Buscas un ID específico? Usa «Consultar ID».</p>
            </StatePanel>
          ) : (
            <>
              <OrdersTable
                orders={explorer.orders}
                criteria={explorer.criteria}
                onSort={handleSort}
                onSelect={setSelectedId}
                highlightId={highlightId}
              />
              <p className="border-t border-rule px-4 py-2.5 font-mono text-[11px] text-ink-3 sm:px-5" aria-live="polite">
                {explorer.isFiltered ? `${explorer.orders.length} de ${total} pedidos` : `${total} pedidos`}
              </p>
            </>
          )}
        </section>

        <aside className="rounded-[3px] border border-ink bg-surface lg:sticky lg:top-6">
          <NewOrderForm onCreated={setHighlightId} onView={setSelectedId} />
        </aside>
      </div>

      <OrderDetailSheet orderId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  );
}
