import type { OrderStatus } from '@/domain';
import { cn } from '@/presentation/lib/cn';
import { STATUS_APPEARANCE } from '@/presentation/lib/status';

interface Props {
  status: OrderStatus;
  className?: string;
  /** En pantallas pequeñas muestra solo el punto de color (la etiqueta queda para lectores de pantalla). */
  compactOnMobile?: boolean;
}

export function StatusBadge({ status, className, compactOnMobile = false }: Props) {
  const look = STATUS_APPEARANCE[status];
  return (
    <span
      title={compactOnMobile ? look.label : undefined}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em]',
        look.wash,
        look.text,
        compactOnMobile && 'max-sm:size-5 max-sm:justify-center max-sm:px-0',
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', look.dot, compactOnMobile && 'max-sm:size-2')} />
      <span className={cn(compactOnMobile && 'max-sm:sr-only')}>{look.label}</span>
    </span>
  );
}
