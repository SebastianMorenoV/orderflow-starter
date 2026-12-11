import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2, Plus, WifiOff } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  createOrderSchema,
  EMPTY_CREATE_ORDER_FORM,
  toNewOrder,
  useCreateOrder,
  useOrderQuote,
  useServiceHealth,
  type CreateOrderFormInput,
  type CreateOrderFormOutput,
} from '@/application';
import { ORDER_RULES, fromCents } from '@/domain';
import { Button } from '@/presentation/components/ui/button';
import { Field } from '@/presentation/components/ui/field';
import { describeError } from '@/presentation/lib/error-copy';
import { formatMoney, formatOrderId } from '@/presentation/lib/format';
import { IncentiveHint, IncentiveScale, QuoteBreakdown } from './quote-breakdown';

interface Props {
  onCreated: (id: number) => void;
  onView: (id: number) => void;
}

/** Captura de pedido (POST /api/orders) con vista previa de descuento y envío en tiempo real. */
export function NewOrderForm({ onCreated, onView }: Props) {
  const create = useCreateOrder();
  const health = useServiceHealth();
  const form = useForm<CreateOrderFormInput, unknown, CreateOrderFormOutput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: EMPTY_CREATE_ORDER_FORM,
    mode: 'onTouched',
  });
  const { register, handleSubmit, formState, reset, control } = form;
  const totalInput = useWatch({ control, name: 'total' });
  const quote = useOrderQuote(totalInput);
  const serverError = create.error ? describeError(create.error) : null;
  const offline = health.data?.status === 'UNREACHABLE';

  const onSubmit = handleSubmit((values) => {
    create.mutate(toNewOrder(values), {
      onSuccess: (order) => {
        reset(EMPTY_CREATE_ORDER_FORM);
        onCreated(order.id);
        toast.success(`Pedido ${formatOrderId(order.id)} registrado`, {
          description: `${order.customerId} · ${formatMoney(order.totalCents)}`,
          action: { label: 'Ver detalle', onClick: () => onView(order.id) },
        });
      },
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby="new-order-title" className="flex flex-col">
      <header className="border-b border-rule px-5 pb-3 pt-4">
        <p className="eyebrow">POST /api/orders</p>
        <h2 id="new-order-title" className="mt-1 font-display text-[30px] leading-none">
          Nuevo pedido
        </h2>
      </header>

      <div className="space-y-4 px-5 py-5">
        <Field
          label="Cliente"
          placeholder="p. ej. acme-norte"
          autoComplete="off"
          spellCheck={false}
          hint={`Identificador del cliente, mínimo ${ORDER_RULES.customerIdMinLength} caracteres.`}
          error={formState.errors.customerId?.message}
          {...register('customerId', { onChange: () => create.reset() })}
        />
        <Field
          label="Subtotal"
          prefix="$"
          inputMode="decimal"
          placeholder="0.00"
          autoComplete="off"
          className="font-mono tabular"
          hint={`Mayor a $0 y hasta ${formatMoney(ORDER_RULES.maxTotalCents)}.`}
          error={formState.errors.total?.message}
          {...register('total', { onChange: () => create.reset() })}
        />
      </div>

      <section aria-labelledby="quote-title" aria-live="polite" className="mx-5 rounded-[3px] border border-rule bg-paper px-4 pb-4 pt-3">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 id="quote-title" className="eyebrow">
            Vista previa
          </h3>
          <span className="font-mono text-[10px] text-ink-3">reglas OrderService</span>
        </div>
        <QuoteBreakdown quote={quote} />
        <div className="mt-4 space-y-2 border-t border-rule pt-3">
          <IncentiveScale quote={quote} />
          <IncentiveHint quote={quote} />
        </div>
      </section>

      <div className="space-y-3 px-5 pb-5 pt-4">
        {serverError && (
          <div role="alert" className="flex gap-2.5 rounded-[3px] border border-cancelled/30 bg-cancelled-wash px-3 py-2.5 text-[13px] text-cancelled">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">{serverError.title}</p>
              <p className="text-cancelled/85">{serverError.detail}</p>
            </div>
          </div>
        )}
        {offline && !serverError && (
          <p className="flex items-center gap-2 text-[13px] text-caution">
            <WifiOff aria-hidden className="size-3.5" />
            orders-api no responde; el envío fallará hasta que vuelva.
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full" disabled={create.isPending}>
          {create.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          {create.isPending ? 'Registrando…' : 'Registrar pedido'}
        </Button>
        <p className="text-[12px] leading-relaxed text-ink-3">
          La API registra el subtotal{quote ? ` (${fromCents(quote.subtotalCents).toFixed(2)})` : ''}; el descuento y el envío son el
          cálculo de referencia de <span className="font-mono">OrderService</span>.
        </p>
      </div>
    </form>
  );
}
