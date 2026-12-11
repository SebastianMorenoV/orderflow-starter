import { describe, expect, it } from 'vitest';
import { applyOrderCriteria, DEFAULT_ORDER_CRITERIA, summarizeOrders } from './order-collection';
import type { Order } from './order';

const orders: Order[] = [
  { id: 1001, customerId: 'acme-norte', totalCents: 15_000, status: 'CREATED' },
  { id: 1002, customerId: 'Beta-Sur', totalCents: 120_000, status: 'CONFIRMED' },
  { id: 1003, customerId: 'acme-centro', totalCents: 60_000, status: 'CANCELLED' },
  { id: 1004, customerId: 'gamma', totalCents: 30_000, status: 'CREATED' },
];

describe('applyOrderCriteria', () => {
  it('ordena por id descendente por defecto', () => {
    expect(applyOrderCriteria(orders, DEFAULT_ORDER_CRITERIA).map((o) => o.id)).toEqual([1004, 1003, 1002, 1001]);
  });

  it('filtra por estado', () => {
    const result = applyOrderCriteria(orders, { ...DEFAULT_ORDER_CRITERIA, status: 'CREATED' });
    expect(result.map((o) => o.id)).toEqual([1004, 1001]);
  });

  it('busca por cliente sin distinguir mayúsculas y por id con #', () => {
    expect(applyOrderCriteria(orders, { ...DEFAULT_ORDER_CRITERIA, search: 'ACME' })).toHaveLength(2);
    expect(applyOrderCriteria(orders, { ...DEFAULT_ORDER_CRITERIA, search: '#1002' }).map((o) => o.id)).toEqual([1002]);
  });

  it('ordena por total ascendente', () => {
    const result = applyOrderCriteria(orders, { ...DEFAULT_ORDER_CRITERIA, sortKey: 'total', sortDirection: 'asc' });
    expect(result.map((o) => o.id)).toEqual([1001, 1004, 1003, 1002]);
  });

  it('no muta la colección original', () => {
    const copy = [...orders];
    applyOrderCriteria(orders, { ...DEFAULT_ORDER_CRITERIA, sortKey: 'customerId', sortDirection: 'asc' });
    expect(orders).toEqual(copy);
  });
});

describe('summarizeOrders', () => {
  it('resume estados y excluye cancelados del monto', () => {
    expect(summarizeOrders(orders)).toEqual({
      count: 4,
      byStatus: { CREATED: 2, CONFIRMED: 1, CANCELLED: 1 },
      grossCents: 165_000,
      averageCents: 55_000,
      uniqueCustomers: 4,
    });
  });

  it('maneja colección vacía', () => {
    expect(summarizeOrders([])).toMatchObject({ count: 0, grossCents: 0, averageCents: 0 });
  });
});
