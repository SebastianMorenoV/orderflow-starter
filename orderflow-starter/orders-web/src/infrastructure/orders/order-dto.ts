import { isOrderStatus, toCents, UnexpectedResponseError, type Order } from '@/domain';

/** Forma JSON de mx.edu.orderflow.orders.Order */
export interface OrderDto {
  id: number;
  customerId: string;
  total: number;
  status: string;
}

function isOrderDto(value: unknown): value is OrderDto {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'number' && typeof v.customerId === 'string' && typeof v.total === 'number' && typeof v.status === 'string';
}

export function toOrder(value: unknown): Order {
  if (!isOrderDto(value) || !isOrderStatus(value.status)) {
    throw new UnexpectedResponseError(null, 'La API devolvió un pedido con formato desconocido');
  }
  return { id: value.id, customerId: value.customerId, totalCents: toCents(value.total), status: value.status };
}
