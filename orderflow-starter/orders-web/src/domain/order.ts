import type { Cents } from './money';

export const ORDER_STATUSES = ['CREATED', 'CONFIRMED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  readonly id: number;
  readonly customerId: string;
  readonly totalCents: Cents;
  readonly status: OrderStatus;
}

export interface NewOrder {
  readonly customerId: string;
  readonly totalCents: Cents;
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Reglas de validación de OrderService.create */
export const ORDER_RULES = {
  customerIdMinLength: 3,
  maxTotalCents: 5_000_000, // 50,000.00
} as const;

export type NewOrderViolation = 'CUSTOMER_ID_TOO_SHORT' | 'TOTAL_NOT_POSITIVE' | 'TOTAL_EXCEEDS_MAX';

export function validateNewOrder(order: NewOrder): NewOrderViolation[] {
  const violations: NewOrderViolation[] = [];
  if (order.customerId.trim().length < ORDER_RULES.customerIdMinLength) violations.push('CUSTOMER_ID_TOO_SHORT');
  if (!(order.totalCents > 0)) violations.push('TOTAL_NOT_POSITIVE');
  else if (order.totalCents > ORDER_RULES.maxTotalCents) violations.push('TOTAL_EXCEEDS_MAX');
  return violations;
}

/** Interpreta un ID de pedido escrito por el usuario ("1001", "#1001"). */
export function parseOrderId(input: string): number | null {
  const normalized = input.trim().replace(/^#/, '');
  if (!/^\d{1,15}$/.test(normalized)) return null;
  const id = Number(normalized);
  return id > 0 ? id : null;
}
