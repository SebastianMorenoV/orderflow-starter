import type { OrderStatus } from '@/domain';

interface StatusAppearance {
  readonly label: string;
  readonly description: string;
  readonly text: string;
  readonly wash: string;
  readonly dot: string;
}

export const STATUS_APPEARANCE: Record<OrderStatus, StatusAppearance> = {
  CREATED: {
    label: 'Creado',
    description: 'Registrado, pendiente de confirmación',
    text: 'text-created',
    wash: 'bg-created-wash',
    dot: 'bg-created',
  },
  CONFIRMED: {
    label: 'Confirmado',
    description: 'Aceptado para surtido',
    text: 'text-confirmed',
    wash: 'bg-confirmed-wash',
    dot: 'bg-confirmed',
  },
  CANCELLED: {
    label: 'Cancelado',
    description: 'Anulado; no suma al monto activo',
    text: 'text-cancelled',
    wash: 'bg-cancelled-wash',
    dot: 'bg-cancelled',
  },
};
