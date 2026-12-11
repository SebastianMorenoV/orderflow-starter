import * as Tooltip from '@radix-ui/react-tooltip';
import { RefreshCw } from 'lucide-react';
import { HEALTH_POLL_MS, useServiceHealth } from '@/application';
import type { ServiceStatus } from '@/domain';
import { cn } from '@/presentation/lib/cn';
import { formatRelative, formatTime } from '@/presentation/lib/format';
import { useNow } from '@/presentation/lib/use-now';

const LOOK: Record<ServiceStatus | 'CHECKING', { label: string; dot: string; text: string }> = {
  CHECKING: { label: 'Verificando API…', dot: 'bg-ink-3', text: 'text-ink-2' },
  UP: { label: 'API en línea', dot: 'bg-confirmed', text: 'text-confirmed' },
  DOWN: { label: 'API degradada', dot: 'bg-caution', text: 'text-caution' },
  OUT_OF_SERVICE: { label: 'API fuera de servicio', dot: 'bg-caution', text: 'text-caution' },
  UNKNOWN: { label: 'Estado desconocido', dot: 'bg-caution', text: 'text-caution' },
  UNREACHABLE: { label: 'API sin respuesta', dot: 'bg-cancelled', text: 'text-cancelled' },
};

/** Indicador vivo de /actuator/health con latencia y última verificación. */
export function HealthIndicator() {
  const { data, isFetching, refetch, isError } = useServiceHealth();
  const now = useNow();
  const status: ServiceStatus | 'CHECKING' = data?.status ?? (isError ? 'UNKNOWN' : 'CHECKING');
  const look = LOOK[status];

  return (
    <Tooltip.Provider delayDuration={150}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            type="button"
            onClick={() => void refetch()}
            className="group inline-flex items-center gap-2.5 rounded-[3px] border border-rule bg-surface py-1.5 pl-2.5 pr-3 text-left transition-colors hover:border-rule-strong"
            aria-label={`${look.label}. Verificar ahora`}
          >
            <span className="relative flex size-2.5 items-center justify-center" aria-hidden>
              {status === 'UP' && <span className={cn('absolute inset-0 rounded-full animate-pulse-ring', look.dot)} />}
              <span className={cn('relative size-2 rounded-full', look.dot)} />
            </span>
            <span className="flex flex-col leading-tight">
              <span role="status" aria-live="polite" className={cn('text-[13px] font-medium', look.text)}>
                {look.label}
              </span>
              <span className="font-mono text-[11px] text-ink-3 tabular">
                {data?.latencyMs != null ? `${data.latencyMs} ms · ` : ''}
                {data ? formatRelative(data.checkedAt, now) : 'sondeando'}
              </span>
            </span>
            <RefreshCw
              aria-hidden
              className={cn('ml-1 size-3.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100', isFetching && 'animate-spin opacity-100')}
            />
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            side="bottom"
            align="end"
            sideOffset={8}
            className="z-50 w-64 rounded-[3px] bg-ink px-3 py-2.5 text-[12px] leading-relaxed text-paper shadow-lg"
          >
            <p className="font-mono text-[11px] text-paper/60">GET /actuator/health</p>
            <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
              <dt className="text-paper/60">Estado</dt>
              <dd className="font-mono">{data?.status ?? '—'}</dd>
              <dt className="text-paper/60">Latencia</dt>
              <dd className="font-mono">{data?.latencyMs != null ? `${data.latencyMs} ms` : '—'}</dd>
              <dt className="text-paper/60">Verificado</dt>
              <dd className="font-mono">{data ? formatTime(data.checkedAt) : '—'}</dd>
            </dl>
            <p className="mt-2 text-paper/60">Se verifica cada {HEALTH_POLL_MS / 1000} s. Clic para verificar ahora.</p>
            <Tooltip.Arrow className="fill-ink" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
