import { AlertTriangle, Check, RotateCw, SearchX } from 'lucide-react';
import { useOrderDetail, useOrderPricing } from '@/application';
import { fromCents, ORDER_STATUSES, OrderNotFoundError, type Order, type OrderStatus } from '@/domain';
import { Button } from '@/presentation/components/ui/button';
import { Sheet } from '@/presentation/components/ui/sheet';
import { Skeleton } from '@/presentation/components/ui/skeleton';
import { StatePanel } from '@/presentation/components/ui/state-panel';
import { cn } from '@/presentation/lib/cn';
import { describeError } from '@/presentation/lib/error-copy';
import { formatMoney, formatOrderId, formatTime } from '@/presentation/lib/format';
import { STATUS_APPEARANCE } from '@/presentation/lib/status';
import { QuoteBreakdown } from './quote-breakdown';
import { StatusBadge } from './status-badge';

interface Props {
  orderId: number | null;
  onClose: () => void;
}

/** Panel de detalle: consulta GET /api/orders/{id} y muestra el desglose según OrderService. */
export function OrderDetailSheet({ orderId, onClose }: Props) {
  const query = useOrderDetail(orderId);

  return (
    <Sheet
      open={orderId !== null}
      onOpenChange={(open) => !open && onClose()}
      title={orderId !== null ? `Pedido ${formatOrderId(orderId)}` : 'Pedido'}
      description={<span className="font-mono">GET /api/orders/{orderId ?? '{id}'}</span>}
    >
      {query.isPending ? (
        <DetailSkeleton />
      ) : query.isError ? (
        <DetailError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <DetailBody order={query.data} refreshing={query.isPlaceholderData || query.isFetching} fetchedAt={query.dataUpdatedAt} />
      )}
    </Sheet>
  );
}

function DetailBody({ order, refreshing, fetchedAt }: { order: Order; refreshing: boolean; fetchedAt: number }) {
  const pricing = useOrderPricing(order.totalCents);

  return (
    <div className="space-y-7">
      <section className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-rule pb-6">
        <Fact label="Cliente">
          <span className="break-all text-[15px] text-ink">{order.customerId}</span>
        </Fact>
        <Fact label="Estado">
          <StatusBadge status={order.status} />
        </Fact>
        <Fact label="Subtotal registrado">
          <span className="font-mono text-[22px] font-medium tracking-tight tabular">{formatMoney(order.totalCents)}</span>
        </Fact>
        <Fact label="Sincronizado">
          <span className="font-mono text-[13px] text-ink-2 tabular" aria-live="polite">
            {refreshing ? 'actualizando…' : fetchedAt ? formatTime(new Date(fetchedAt)) : '—'}
          </span>
        </Fact>
      </section>

      <section aria-labelledby="pricing-title">
        <h3 id="pricing-title" className="eyebrow mb-3">
          Liquidación según reglas de OrderService
        </h3>
        <div className="rounded-[3px] border border-rule bg-paper px-4 py-3.5">
          <QuoteBreakdown quote={pricing} />
        </div>
      </section>

      <section aria-labelledby="lifecycle-title">
        <h3 id="lifecycle-title" className="eyebrow mb-3">
          Ciclo de vida
        </h3>
        <Lifecycle status={order.status} />
      </section>

      <details className="group rounded-[3px] border border-rule">
        <summary className="cursor-pointer select-none px-4 py-2.5 text-[13px] text-ink-2 hover:text-ink">Representación JSON (contrato de la API)</summary>
        <pre className="overflow-x-auto border-t border-rule bg-ink px-4 py-3 font-mono text-[12px] leading-relaxed text-paper">
          {JSON.stringify({ id: order.id, customerId: order.customerId, total: fromCents(order.totalCents), status: order.status }, null, 2)}
        </pre>
      </details>
    </div>
  );
}

/** CREATED → CONFIRMED | CANCELLED (las transiciones de OrderService). */
function Lifecycle({ status }: { status: OrderStatus }) {
  return (
    <ol className="space-y-0">
      {ORDER_STATUSES.map((s, i) => {
        const look = STATUS_APPEARANCE[s];
        const reached = s === 'CREATED' || s === status;
        const current = s === status;
        const branch = i > 0;
        return (
          <li key={s} className={cn('relative flex gap-3 pb-4 last:pb-0', branch && 'pl-5')}>
            {branch && <span aria-hidden className="absolute left-[5px] top-0 h-3 w-3 rounded-bl-[3px] border-b border-l border-rule-strong" />}
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border',
                reached ? cn('border-transparent text-paper', look.dot) : 'border-rule-strong bg-surface',
              )}
            >
              {reached && <Check className="size-3" strokeWidth={3} />}
            </span>
            <div className={cn(!reached && 'opacity-55')}>
              <p className="text-[14px] font-medium text-ink">
                {look.label}
                {current && <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">actual</span>}
              </p>
              <p className="text-[13px] text-ink-3">{look.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="eyebrow">{label}</p>
      <div>{children}</div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando pedido">
      <div className="grid grid-cols-2 gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-32" />
          </div>
        ))}
      </div>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

function DetailError({ error, onRetry, retrying }: { error: Error; onRetry: () => void; retrying: boolean }) {
  const copy = describeError(error);
  const notFound = error instanceof OrderNotFoundError;
  return (
    <div className="-mx-6 -my-5">
      <StatePanel
        icon={notFound ? SearchX : AlertTriangle}
        tone={notFound ? 'neutral' : 'danger'}
        role="alert"
        title={copy.title}
        action={
          !notFound && (
            <Button size="sm" onClick={onRetry} disabled={retrying}>
              <RotateCw className={cn('size-3.5', retrying && 'animate-spin')} aria-hidden />
              Reintentar
            </Button>
          )
        }
      >
        <p>{copy.detail}</p>
        {notFound && (
          <p className="mt-2 text-ink-3">
            Los pedidos viven en memoria: si orders-api se reinició, los IDs anteriores ya no existen.
          </p>
        )}
      </StatePanel>
    </div>
  );
}
