import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ORDER_STATUSES, parseOrderId, type OrderCriteria, type OrderSummary, type StatusFilter } from '@/domain';
import { inputBase } from '@/presentation/components/ui/field';
import { cn } from '@/presentation/lib/cn';
import { STATUS_APPEARANCE } from '@/presentation/lib/status';

interface Props {
  criteria: OrderCriteria;
  summary: OrderSummary;
  onCriteriaChange: (patch: Partial<OrderCriteria>) => void;
  onOpenById: (id: number) => void;
}

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  ...ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_APPEARANCE[s].label })),
];

export function OrderToolbar({ criteria, summary, onCriteriaChange, onOpenById }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);

  // Atajo "/" para enfocar la búsqueda (como en herramientas operativas).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const countFor = (f: StatusFilter) => (f === 'ALL' ? summary.count : summary.byStatus[f]);

  return (
    <div className="flex flex-col gap-3 border-b border-rule px-4 py-3 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <label htmlFor="order-search" className="sr-only">
            Buscar por cliente o ID
          </label>
          <input
            ref={searchRef}
            id="order-search"
            type="search"
            value={criteria.search}
            onChange={(e) => onCriteriaChange({ search: e.target.value })}
            placeholder="Buscar cliente o #ID"
            autoComplete="off"
            className={cn(inputBase, 'h-9 pl-9 pr-14 text-sm [&::-webkit-search-cancel-button]:hidden')}
          />
          {criteria.search ? (
            <button
              type="button"
              onClick={() => onCriteriaChange({ search: '' })}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[2px] p-1 text-ink-3 hover:text-ink"
              aria-label="Limpiar búsqueda"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[2px] border border-rule px-1.5 font-mono text-[10px] text-ink-3">
              /
            </kbd>
          )}
        </div>

        <ToggleGroup.Root
          type="single"
          value={criteria.status}
          onValueChange={(v) => v && onCriteriaChange({ status: v as StatusFilter })}
          aria-label="Filtrar por estado"
          className="flex w-full overflow-x-auto rounded-[3px] border border-rule-strong bg-surface p-0.5 sm:w-auto"
        >
          {FILTERS.map((f) => (
            <ToggleGroup.Item
              key={f.value}
              value={f.value}
              className={cn(
                'inline-flex h-7 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[2px] px-2.5 text-[13px] text-ink-2 transition-colors sm:flex-none',
                'hover:text-ink data-[state=on]:bg-ink data-[state=on]:text-paper',
              )}
            >
              {f.label}
              <span className="font-mono text-[11px] tabular opacity-70">{countFor(f.value)}</span>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>

      <OpenByIdForm onOpenById={onOpenById} />
    </div>
  );
}

/** Consulta directa GET /api/orders/{id}, incluso para pedidos fuera del filtro actual. */
function OpenByIdForm({ onOpenById }: { onOpenById: (id: number) => void }) {
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = parseOrderId(value);
    setInvalid(id === null);
    if (id !== null) {
      onOpenById(id);
      setValue('');
    }
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-2" aria-label="Consultar pedido por ID">
      <label htmlFor="order-id-lookup" className="eyebrow whitespace-nowrap">
        Consultar ID
      </label>
      <div className="relative w-full sm:w-32">
        <input
          id="order-id-lookup"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setInvalid(false);
          }}
          placeholder="1001"
          aria-invalid={invalid || undefined}
          title={invalid ? 'Ingresa un ID numérico' : undefined}
          className={cn(inputBase, 'h-9 pr-9 font-mono text-sm')}
        />
        <button
          type="submit"
          aria-label="Abrir pedido"
          className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-[2px] text-ink-2 hover:bg-sunken hover:text-ink"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </form>
  );
}
