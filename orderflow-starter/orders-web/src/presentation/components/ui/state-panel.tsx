import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/presentation/lib/cn';

interface Props {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: 'neutral' | 'danger';
  role?: 'status' | 'alert';
}

/** Estado vacío / error con mensaje concreto y una acción siguiente. */
export function StatePanel({ icon: Icon, title, children, action, tone = 'neutral', role = 'status' }: Props) {
  return (
    <div role={role} className="flex flex-col items-start gap-3 px-5 py-12 sm:px-8 sm:py-16">
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-[3px] border',
          tone === 'danger' ? 'border-cancelled/30 bg-cancelled-wash text-cancelled' : 'border-rule bg-paper text-ink-2',
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="max-w-md space-y-1.5">
        <h3 className="font-display text-[26px] leading-tight">{title}</h3>
        {children && <div className="text-sm leading-relaxed text-ink-2">{children}</div>}
      </div>
      {action}
    </div>
  );
}
