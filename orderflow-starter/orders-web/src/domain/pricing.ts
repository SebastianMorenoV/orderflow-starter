import { percentOf, type Cents } from './money';

/** Reglas comerciales espejo de OrderService (orders-api). */
export const PRICING_RULES = {
  tier1: { thresholdCents: 100_000, percent: 10 }, // >= 1,000.00 → 10 %
  tier2: { thresholdCents: 50_000, percent: 5 }, //   >= 500.00   → 5 %
  freeShippingThresholdCents: 30_000, //               neto >= 300.00 → envío gratis
  standardShippingCents: 5_000, //                     50.00
} as const;

export type DiscountTier = 'TIER_1' | 'TIER_2' | 'NONE';

export function discountTierFor(subtotal: Cents): DiscountTier {
  if (subtotal >= PRICING_RULES.tier1.thresholdCents) return 'TIER_1';
  if (subtotal >= PRICING_RULES.tier2.thresholdCents) return 'TIER_2';
  return 'NONE';
}

export function discountPercentFor(tier: DiscountTier): number {
  if (tier === 'TIER_1') return PRICING_RULES.tier1.percent;
  if (tier === 'TIER_2') return PRICING_RULES.tier2.percent;
  return 0;
}

/** OrderService.calculateDiscount */
export function calculateDiscount(amount: Cents): Cents {
  if (!(amount > 0)) throw new RangeError('amount must be positive');
  return percentOf(amount, discountPercentFor(discountTierFor(amount)));
}

/** OrderService.calculateShippingCost */
export function calculateShippingCost(amountAfterDiscount: Cents): Cents {
  if (amountAfterDiscount < 0) throw new RangeError('amount cannot be negative');
  return amountAfterDiscount >= PRICING_RULES.freeShippingThresholdCents ? 0 : PRICING_RULES.standardShippingCents;
}

/** OrderService.calculateFinalTotal */
export function calculateFinalTotal(subtotal: Cents): Cents {
  if (!(subtotal > 0)) throw new RangeError('subtotal must be positive');
  const net = subtotal - calculateDiscount(subtotal);
  return net + calculateShippingCost(net);
}

export interface NextIncentive {
  readonly kind: 'DISCOUNT' | 'FREE_SHIPPING';
  readonly percent: number; // solo para DISCOUNT
  readonly missingCents: Cents; // subtotal adicional necesario
}

export interface OrderQuote {
  readonly subtotalCents: Cents;
  readonly tier: DiscountTier;
  readonly discountPercent: number;
  readonly discountCents: Cents;
  readonly netCents: Cents;
  readonly shippingCents: Cents;
  readonly freeShipping: boolean;
  readonly totalCents: Cents;
  readonly nextIncentive: NextIncentive | null;
}

/** Desglose completo de precio para un subtotal (> 0). */
export function quoteOrder(subtotal: Cents): OrderQuote {
  const tier = discountTierFor(subtotal);
  const discountCents = calculateDiscount(subtotal);
  const netCents = subtotal - discountCents;
  const shippingCents = calculateShippingCost(netCents);
  return {
    subtotalCents: subtotal,
    tier,
    discountPercent: discountPercentFor(tier),
    discountCents,
    netCents,
    shippingCents,
    freeShipping: shippingCents === 0,
    totalCents: netCents + shippingCents,
    nextIncentive: nextIncentiveFor(subtotal, shippingCents === 0),
  };
}

function nextIncentiveFor(subtotal: Cents, freeShipping: boolean): NextIncentive | null {
  // Por debajo de 300 el envío gratis es el incentivo más cercano (sin descuento, neto = subtotal).
  if (!freeShipping && subtotal < PRICING_RULES.tier2.thresholdCents) {
    return { kind: 'FREE_SHIPPING', percent: 0, missingCents: PRICING_RULES.freeShippingThresholdCents - subtotal };
  }
  if (subtotal < PRICING_RULES.tier2.thresholdCents) {
    return { kind: 'DISCOUNT', percent: PRICING_RULES.tier2.percent, missingCents: PRICING_RULES.tier2.thresholdCents - subtotal };
  }
  if (subtotal < PRICING_RULES.tier1.thresholdCents) {
    return { kind: 'DISCOUNT', percent: PRICING_RULES.tier1.percent, missingCents: PRICING_RULES.tier1.thresholdCents - subtotal };
  }
  return null;
}
