import { z } from 'zod';
import { ORDER_RULES, parseMoneyInput, fromCents, type NewOrder } from '@/domain';

const maxLabel = fromCents(ORDER_RULES.maxTotalCents).toLocaleString('es-MX', { minimumFractionDigits: 2 });

/** Esquema del formulario: refleja las validaciones de OrderService.create. */
export const createOrderSchema = z.object({
  customerId: z
    .string()
    .trim()
    .min(ORDER_RULES.customerIdMinLength, `Mínimo ${ORDER_RULES.customerIdMinLength} caracteres`)
    .max(64, 'Máximo 64 caracteres'),
  total: z
    .string()
    .trim()
    .min(1, 'Ingresa el subtotal del pedido')
    .transform((value, ctx) => {
      const cents = parseMoneyInput(value);
      if (cents === null) {
        ctx.addIssue({ code: 'custom', message: 'Monto inválido (solo números, máx. 2 decimales)' });
        return z.NEVER;
      }
      return cents;
    })
    .pipe(
      z
        .number()
        .positive('Debe ser mayor a $0.00')
        .max(ORDER_RULES.maxTotalCents, `No puede exceder $${maxLabel}`),
    ),
});

export type CreateOrderFormInput = z.input<typeof createOrderSchema>;
export type CreateOrderFormOutput = z.output<typeof createOrderSchema>;

export function toNewOrder(values: CreateOrderFormOutput): NewOrder {
  return { customerId: values.customerId, totalCents: values.total };
}

export const EMPTY_CREATE_ORDER_FORM: CreateOrderFormInput = { customerId: '', total: '' };
