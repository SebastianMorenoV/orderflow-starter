import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/presentation/lib/cn';

export const inputBase =
  'h-10 w-full rounded-[3px] border border-rule-strong bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3/70 ' +
  'transition-colors hover:border-ink-3 focus:border-ink focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-ink/10 ' +
  'aria-[invalid=true]:border-cancelled aria-[invalid=true]:focus:ring-cancelled/15';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
  error?: string;
  prefix?: string;
}

/** Campo etiquetado y accesible: label, ayuda y error enlazados con aria-describedby. */
export const Field = forwardRef<HTMLInputElement, FieldProps>(({ label, hint, error, prefix, className, id, ...props }, ref) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-[13px] font-medium text-ink-2">
        {label}
      </label>
      <div className="relative">
        {prefix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-ink-3">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputBase, prefix && 'pl-7', className)}
          {...props}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-[13px] text-cancelled">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-[13px] text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  );
});
Field.displayName = 'Field';
