import { PRICING_RULES, type OrderQuote } from '@/domain';
import { cn } from '@/presentation/lib/cn';
import { formatMoney } from '@/presentation/lib/format';

/** Desglose tipo ticket: subtotal → descuento → neto → envío → total. */
export function QuoteBreakdown({ quote, dense = false }: { quote: OrderQuote | null; dense?: boolean }) {
  const dash = '—';
  const rows: { label: string; value: string; tone?: 'muted' | 'credit'; note?: string }[] = [
    { label: 'Subtotal', value: quote ? formatMoney(quote.subtotalCents) : dash },
    {
      label: quote && quote.discountPercent > 0 ? `Descuento ${quote.discountPercent} %` : 'Descuento',
      value: quote ? (quote.discountCents > 0 ? `−${formatMoney(quote.discountCents)}` : formatMoney(0)) : dash,
      tone: quote && quote.discountCents > 0 ? 'credit' : 'muted',
    },
    { label: 'Neto', value: quote ? formatMoney(quote.netCents) : dash },
    {
      label: 'Envío',
      value: quote ? (quote.freeShipping ? 'Gratis' : formatMoney(quote.shippingCents)) : dash,
      tone: quote?.freeShipping ? 'credit' : undefined,
      note: quote && !quote.freeShipping ? 'Estándar' : undefined,
    },
  ];

  return (
    <dl className={cn('font-mono text-[13px] tabular', dense ? 'space-y-1' : 'space-y-1.5')}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4">
          <dt className="font-sans text-ink-2">
            {r.label}
            {r.note && <span className="ml-1.5 text-[11px] text-ink-3">{r.note}</span>}
          </dt>
          <dd className={cn('text-ink', r.tone === 'credit' && 'text-confirmed', r.tone === 'muted' && 'text-ink-3')}>{r.value}</dd>
        </div>
      ))}
      <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-dashed border-rule-strong pt-2.5">
        <dt className="font-sans text-[13px] font-semibold text-ink">Total estimado</dt>
        <dd className="text-[20px] font-semibold tracking-tight text-ink">{quote ? formatMoney(quote.totalCents) : dash}</dd>
      </div>
    </dl>
  );
}

const SCALE_MAX = 120_000; // escala visual hasta $1,200
const MARKERS = [
  { cents: PRICING_RULES.freeShippingThresholdCents },
  { cents: PRICING_RULES.tier2.thresholdCents },
  { cents: PRICING_RULES.tier1.thresholdCents },
];

/** Regla visual de umbrales: muestra dónde cae el subtotal respecto a los incentivos. */
export function IncentiveScale({ quote }: { quote: OrderQuote | null }) {
  const subtotal = quote?.subtotalCents ?? 0;
  const pct = Math.min(subtotal / SCALE_MAX, 1) * 100;

  return (
    <div aria-hidden className="pt-1">
      <div className="relative h-1.5 rounded-[1px] bg-sunken">
        <div className="absolute inset-y-0 left-0 rounded-[1px] bg-ink transition-[width] duration-300" style={{ width: `${pct}%` }} />
        {MARKERS.map((m) => (
          <span
            key={m.cents}
            className={cn('absolute -top-1 h-3.5 w-px', subtotal >= m.cents ? 'bg-paper' : 'bg-ink-3')}
            style={{ left: `${(m.cents / SCALE_MAX) * 100}%` }}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 font-mono text-[10px] text-ink-3">
        {MARKERS.map((m) => (
          <span
            key={m.cents}
            className={cn('absolute -translate-x-1/2 whitespace-nowrap', subtotal >= m.cents && 'text-ink')}
            style={{ left: `${(m.cents / SCALE_MAX) * 100}%` }}
          >
            {formatMoney(m.cents).replace('.00', '')}
          </span>
        ))}
      </div>
    </div>
  );
}

export function IncentiveHint({ quote }: { quote: OrderQuote | null }) {
  if (!quote) {
    return <p className="text-[13px] text-ink-3">Captura un subtotal para ver descuento y envío.</p>;
  }
  const next = quote.nextIncentive;
  if (!next) {
    return <p className="text-[13px] text-confirmed">
        Nivel máximo: {PRICING_RULES.tier1.percent} % de descuento y envío gratis.
      </p>;
  }
  const target = next.kind === 'FREE_SHIPPING' ? 'envío gratis' : `${next.percent} % de descuento`;
  return (
    <p className="text-[13px] text-ink-2">
      Agrega <span className="font-mono font-medium text-ink tabular">{formatMoney(next.missingCents)}</span> para obtener {target}.
    </p>
  );
}
