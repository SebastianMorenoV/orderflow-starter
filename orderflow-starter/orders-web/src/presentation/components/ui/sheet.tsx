import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
}

/** Panel lateral accesible (Radix Dialog): trampa de foco, Esc y aria-modal. */
export function Sheet({ open, onOpenChange, title, description, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-ink/30" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] animate-sheet-in flex-col border-l border-rule-strong bg-surface shadow-[-24px_0_48px_-32px_rgba(23,21,15,0.45)] focus:outline-none">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-6 pb-4 pt-5">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-[34px] leading-none tracking-tight">{title}</Dialog.Title>
              <Dialog.Description className="mt-2 text-[13px] text-ink-3">{description}</Dialog.Description>
            </div>
            <Dialog.Close
              className="-mr-2 rounded-[3px] p-2 text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
              aria-label="Cerrar panel"
            >
              <X className="size-4" />
            </Dialog.Close>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
