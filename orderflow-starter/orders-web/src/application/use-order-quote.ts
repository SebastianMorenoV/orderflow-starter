import { useMemo } from 'react';
import { ORDER_RULES, parseMoneyInput, quoteOrder, type Cents, type OrderQuote } from '@/domain';

function safeQuote(cents: Cents | null | undefined): OrderQuote | null {
  if (cents == null || cents <= 0 || cents > ORDER_RULES.maxTotalCents) return null;
  return quoteOrder(cents);
}

/** Vista previa en tiempo real de descuento/envío para el subtotal capturado en el formulario. */
export function useOrderQuote(totalInput: string | undefined): OrderQuote | null {
  return useMemo(() => safeQuote(parseMoneyInput(totalInput ?? '')), [totalInput]);
}

/** Desglose de precio para un pedido ya registrado. */
export function useOrderPricing(totalCents: Cents | undefined): OrderQuote | null {
  return useMemo(() => safeQuote(totalCents), [totalCents]);
}
