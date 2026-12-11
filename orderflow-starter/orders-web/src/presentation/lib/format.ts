import { fromCents, type Cents } from '@/domain';

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', currencyDisplay: 'narrowSymbol' });
const integer = new Intl.NumberFormat('es-MX');
const time = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const longDate = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatMoney = (cents: Cents): string => money.format(fromCents(cents));
export const formatInteger = (n: number): string => integer.format(n);
export const formatTime = (date: Date): string => time.format(date);
export const formatLongDate = (date: Date): string => longDate.format(date);
export const formatOrderId = (id: number): string => `#${id}`;

export function formatRelative(from: Date, now: Date): string {
  const seconds = Math.max(0, Math.round((now.getTime() - from.getTime()) / 1000));
  if (seconds < 5) return 'ahora';
  if (seconds < 60) return `hace ${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  return `a las ${formatTime(from)}`;
}
