import { describe, expect, it } from 'vitest';
import { isOrderStatus, parseOrderId, validateNewOrder } from './order';

describe('validateNewOrder (reglas de OrderService.create)', () => {
  it('acepta un pedido válido', () => {
    expect(validateNewOrder({ customerId: 'team-demo', totalCents: 15_000 })).toEqual([]);
  });

  it.each(['', '  ', 'ab', ' ab '])('customerId "%s" es demasiado corto', (customerId) => {
    expect(validateNewOrder({ customerId, totalCents: 100 })).toContain('CUSTOMER_ID_TOO_SHORT');
  });

  it.each([
    [0, 'TOTAL_NOT_POSITIVE'],
    [-100, 'TOTAL_NOT_POSITIVE'],
    [5_000_001, 'TOTAL_EXCEEDS_MAX'],
  ])('total %i → %s', (totalCents, violation) => {
    expect(validateNewOrder({ customerId: 'abc', totalCents })).toEqual([violation]);
  });

  it('acepta exactamente el máximo (50,000.00)', () => {
    expect(validateNewOrder({ customerId: 'abc', totalCents: 5_000_000 })).toEqual([]);
  });
});

describe('parseOrderId', () => {
  it.each([
    ['1001', 1001],
    ['#1002', 1002],
    [' 7 ', 7],
  ])('"%s" → %i', (input, id) => {
    expect(parseOrderId(input)).toBe(id);
  });

  it.each(['', '0', 'abc', '-3', '1.5'])('rechaza "%s"', (input) => {
    expect(parseOrderId(input)).toBeNull();
  });
});

describe('isOrderStatus', () => {
  it('reconoce los estados del backend', () => {
    expect(['CREATED', 'CONFIRMED', 'CANCELLED'].every(isOrderStatus)).toBe(true);
    expect(isOrderStatus('SHIPPED')).toBe(false);
  });
});
