/**
 * Dinero representado en centavos enteros para evitar errores de coma flotante
 * y replicar la aritmética de BigDecimal(scale = 2) del backend.
 */
export type Cents = number;

export function toCents(amount: number): Cents {
  if (!Number.isFinite(amount)) throw new RangeError(`Monto inválido: ${amount}`);
  // toPrecision elimina el ruido binario (p. ej. 1.005 * 100 = 100.49999…)
  return Math.round(Number((amount * 100).toPrecision(15)));
}

export function fromCents(cents: Cents): number {
  return cents / 100;
}

/** Multiplica por un porcentaje entero con redondeo HALF_UP (equivalente a setScale(2, HALF_UP)). */
export function percentOf(cents: Cents, percent: number): Cents {
  const raw = cents * percent;
  const sign = Math.sign(raw);
  return (sign * Math.floor((Math.abs(raw) + 50) / 100)) || 0;
}

/**
 * Interpreta una entrada de usuario como monto con máximo 2 decimales.
 * Acepta "1500", "1,500.50", "1500.5". Devuelve null si no es un monto válido.
 */
export function parseMoneyInput(input: string): Cents | null {
  const normalized = input.trim().replace(/[$\s]/g, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [intPart = '0', decPart = ''] = normalized.split('.');
  return Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
}
