import { ORDER_STATUSES, type OrderSummary as Summary } from '@/domain';
import { Skeleton } from '@/presentation/components/ui/skeleton';
import { cn } from '@/presentation/lib/cn';
import { formatInteger, formatMoney } from '@/presentation/lib/format';
import { STATUS_APPEARANCE } from '@/presentation/lib/status';

interface Props {
  summary: Summary;
  loading: boolean;
  unavailable: boolean;
}

/** Franja de métricas tipo "libro mayor": cifras grandes, reglas verticales, sin tarjetas. */
export function OrderSummary({ summary, loading, unavailable }: Props) {
  const value = (render: () => string) => (loading ? null : unavailable ? '—' : render());

  const metrics = [
    { label: 'Pedidos registrados', value: value(() => formatInteger(summary.count)) },
    { label: 'Monto activo', value: value(() => formatMoney(summary.grossCents)), hint: 'Excluye cancelados' },
    { label: 'Ticket promedio', value: value(() => (summary.count ? formatMoney(summary.averageCents) : '—')) },
    { label: 'Clientes únicos', value: value(() => formatInteger(summary.uniqueCustomers)) },
  ];

  return (
    <section aria-label="Resumen de pedidos" className="grid grid-cols-2 border-y border-ink lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)]">
      {metrics.map((m, i) => (
        <div
          key={m.label}
          className={cn('border-rule px-4 py-4 sm:px-5', i % 2 === 1 && 'border-l', i >= 2 && 'border-t lg:border-t-0', i > 0 && 'lg:border-l')}
        >
          <p className="eyebrow">{m.label}</p>
          <p className="mt-2 font-mono text-[22px] font-medium tracking-tight text-ink tabular sm:text-[26px]">
            {m.value ?? <Skeleton className="h-7 w-24" />}
          </p>
          {m.hint && <p className="mt-0.5 text-[12px] text-ink-3">{m.hint}</p>}
        </div>
      ))}
      <StatusDistribution summary={summary} loading={loading} unavailable={unavailable} />
    </section>
  );
}

function StatusDistribution({ summary, loading, unavailable }: Props) {
  const total = summary.count;
  return (
    <div className="col-span-2 border-t border-rule px-4 py-4 sm:px-5 lg:col-span-1 lg:border-l lg:border-t-0">
      <p className="eyebrow">Distribución por estado</p>
      {loading ? (
        <Skeleton className="mt-3 h-2 w-full" />
      ) : (
        <div
          className="mt-3 flex h-2 w-full overflow-hidden rounded-[1px] bg-sunken"
          role="img"
          aria-label={ORDER_STATUSES.map((s) => `${STATUS_APPEARANCE[s].label}: ${summary.byStatus[s]}`).join(', ')}
        >
          {!unavailable &&
            total > 0 &&
            ORDER_STATUSES.map((s) => (
              <span
                key={s}
                className={cn('h-full transition-[width] duration-500', STATUS_APPEARANCE[s].dot)}
                style={{ width: `${(summary.byStatus[s] / total) * 100}%` }}
              />
            ))}
        </div>
      )}
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
        {ORDER_STATUSES.map((s) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn('size-2 rounded-[1px]', STATUS_APPEARANCE[s].dot)} />
            {STATUS_APPEARANCE[s].label}
            <span className="font-mono tabular text-ink">{loading || unavailable ? '–' : summary.byStatus[s]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
