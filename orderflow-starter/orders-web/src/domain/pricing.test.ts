import { describe, expect, it } from 'vitest';
import { calculateDiscount, calculateFinalTotal, calculateShippingCost, quoteOrder } from './pricing';
import { toCents } from './money';

describe('calculateDiscount (espejo de OrderService)', () => {
  it.each([
    ['499.99', '0.00'],
    ['500.00', '25.00'],
    ['999.99', '50.00'], // 49.9995 → HALF_UP
    ['1000.00', '100.00'],
    ['1234.55', '123.46'], // 123.455 → HALF_UP
  ])('%s → %s', (amount, expected) => {
    expect(calculateDiscount(toCents(Number(amount)))).toBe(toCents(Number(expected)));
  });

  it.each([0, -100])('rechaza montos no positivos (%i)', (amount) => {
    expect(() => calculateDiscount(amount)).toThrow(RangeError);
  });
});

describe('calculateShippingCost', () => {
  it.each([
    [0, 5_000],
    [29_999, 5_000],
    [30_000, 0],
    [95_000, 0],
  ])('neto %i → %i', (net, expected) => {
    expect(calculateShippingCost(net)).toBe(expected);
  });

  it('rechaza montos negativos', () => {
    expect(() => calculateShippingCost(-1)).toThrow(RangeError);
  });
});

describe('calculateFinalTotal', () => {
  it('100.00 → 150.00 (sin descuento + envío estándar)', () => {
    expect(calculateFinalTotal(10_000)).toBe(15_000);
  });

  it('1000.00 → 900.00 (10 % + envío gratis)', () => {
    expect(calculateFinalTotal(100_000)).toBe(90_000);
  });

  it('rechaza subtotal cero', () => {
    expect(() => calculateFinalTotal(0)).toThrow(RangeError);
  });
});

describe('quoteOrder', () => {
  it('desglosa un pedido del nivel 5 %', () => {
    expect(quoteOrder(60_000)).toEqual({
      subtotalCents: 60_000,
      tier: 'TIER_2',
      discountPercent: 5,
      discountCents: 3_000,
      netCents: 57_000,
      shippingCents: 0,
      freeShipping: true,
      totalCents: 57_000,
      nextIncentive: { kind: 'DISCOUNT', percent: 10, missingCents: 40_000 },
    });
  });

  it('sugiere envío gratis por debajo de 300', () => {
    const q = quoteOrder(25_000);
    expect(q.shippingCents).toBe(5_000);
    expect(q.totalCents).toBe(30_000);
    expect(q.nextIncentive).toEqual({ kind: 'FREE_SHIPPING', percent: 0, missingCents: 5_000 });
  });

  it('sugiere 5 % entre 300 y 500', () => {
    expect(quoteOrder(40_000).nextIncentive).toEqual({ kind: 'DISCOUNT', percent: 5, missingCents: 10_000 });
  });

  it('no sugiere nada en el nivel máximo', () => {
    const q = quoteOrder(5_000_000);
    expect(q.tier).toBe('TIER_1');
    expect(q.nextIncentive).toBeNull();
  });
});
