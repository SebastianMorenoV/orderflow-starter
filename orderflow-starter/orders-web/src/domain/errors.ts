/** Errores de dominio: la infraestructura traduce respuestas HTTP a estos tipos. */
export abstract class OrderFlowError extends Error {
  abstract readonly kind: 'NOT_FOUND' | 'REJECTED' | 'UNREACHABLE' | 'UNEXPECTED';
}

export class OrderNotFoundError extends OrderFlowError {
  readonly kind = 'NOT_FOUND' as const;
  constructor(readonly orderId: number) {
    super(`No existe el pedido #${orderId}`);
  }
}

/** La API rechazó la operación por una regla de negocio (HTTP 400). */
export class OrderRejectedError extends OrderFlowError {
  readonly kind = 'REJECTED' as const;
  constructor(readonly reason: string) {
    super(reason);
  }
}

export class ServiceUnreachableError extends OrderFlowError {
  readonly kind = 'UNREACHABLE' as const;
  constructor() {
    super('No se pudo contactar a orders-api');
  }
}

export class UnexpectedResponseError extends OrderFlowError {
  readonly kind = 'UNEXPECTED' as const;
  constructor(readonly httpStatus: number | null, detail?: string) {
    super(detail ?? `Respuesta inesperada${httpStatus ? ` (HTTP ${httpStatus})` : ''}`);
  }
}
