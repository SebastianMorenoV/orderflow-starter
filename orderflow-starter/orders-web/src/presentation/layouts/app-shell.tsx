import type { ReactNode } from 'react';
import { HealthIndicator } from '@/presentation/components/health/health-indicator';
import { formatLongDate } from '@/presentation/lib/format';

/** Cabecera tipo cabezal editorial + contenedor de página. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[3px] focus:bg-ink focus:px-3 focus:py-2 focus:text-paper"
      >
        Saltar al contenido
      </a>
      <header className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
          <div className="flex items-end gap-4">
            <Wordmark />
            <div className="hidden pb-1 sm:block">
              <p className="eyebrow">Mesa de control</p>
              <p className="text-[13px] text-ink-2 first-letter:uppercase">{formatLongDate(new Date())}</p>
            </div>
          </div>
          <HealthIndicator />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
        {children}
      </main>
      <footer className="mx-auto max-w-[1440px] px-4 pb-8 sm:px-8">
        <div className="flex flex-wrap justify-between gap-2 border-t border-rule pt-4 font-mono text-[11px] text-ink-3">
          <span>orders-web · conectado a orders-api vía proxy /api · /actuator</span>
          <span>Almacenamiento en memoria: los pedidos se reinician con el servicio.</span>
        </div>
      </footer>
    </div>
  );
}

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden>
        <rect width="32" height="32" rx="5" className="fill-ink" />
        <path d="M9 11h14M9 16h10M9 21h6" className="stroke-paper" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="23" cy="21" r="2.6" className="fill-signal" />
      </svg>
      <h1 className="font-display text-[40px] leading-[0.85] tracking-tight sm:text-[46px]">
        Order<span className="italic">flow</span>
      </h1>
    </div>
  );
}
