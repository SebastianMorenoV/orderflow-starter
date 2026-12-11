import { describe, expect, it } from 'vitest';
import { fromCents, parseMoneyInput, percentOf, toCents } from './money';

describe('toCents / fromCents', () => {
  it.each([
    [1.005, 101],
    [0.1 + 0.2, 30],
    [50000, 5_000_000],
    [150, 15_000],
  ])('%d → %i centavos', (amount, cents) => {
    expect(toCents(amount)).toBe(cents);
  });

  it('rechaza valores no finitos', () => {
    expect(() => toCents(Number.NaN)).toThrow(RangeError);
  });

  it('convierte de vuelta', () => {
    expect(fromCents(123_456)).toBe(1234.56);
  });
});

describe('percentOf (HALF_UP)', () => {
  it.each([
    [99_999, 5, 5_000],
    [123_455, 10, 12_346],
    [123_449, 10, 12_345],
    [0, 10, 0],
  ])('%i × %i %% → %i', (cents, pct, expected) => {
    expect(percentOf(cents, pct)).toBe(expected);
  });
});

describe('parseMoneyInput', () => {
  it.each([
    ['1500', 150_000],
    ['1,500.5', 150_050],
    ['$ 0.99', 99],
    ['  250.00 ', 25_000],
  ])('"%s" → %i', (input, expected) => {
    expect(parseMoneyInput(input)).toBe(expected);
  });

  it.each(['', 'abc', '1.234', '-5', '1e3', '12.'])('rechaza "%s"', (input) => {
    expect(parseMoneyInput(input)).toBeNull();
  });
});
