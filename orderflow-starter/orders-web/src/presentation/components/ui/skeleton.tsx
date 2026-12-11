import { cn } from '@/presentation/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block animate-pulse rounded-[2px] bg-sunken', className)} />;
}
