import { OrderFlowError } from '@/domain';

export interface ErrorCopy {
  readonly title: string;
  readonly detail: string;
  readonly offline: boolean;
}

/** Traducciones de los mensajes que devuelve OrderService (IllegalArgumentException). */
const API_REASONS: Record<string, string> = {
  'customerId required and must be at least 3 characters': 'El identificador de cliente es obligatorio y debe tener al menos 3 caracteres.',
  'total must be positive': 'El total debe ser mayor a $0.00.',
  'total cannot exceed maximum limit of 50000.00': 'El total no puede exceder el límite de $50,000.00.',
};

export function describeError(error: unknown): ErrorCopy {
  if (error instanceof OrderFlowError) {
    switch (error.kind) {
      case 'UNREACHABLE':
        return {
          title: 'Sin conexión con orders-api',
          detail: 'El servicio no responde en :8080. Verifica que el backend esté levantado.',
          offline: true,
        };
      case 'NOT_FOUND':
        return { title: 'Pedido no encontrado', detail: error.message, offline: false };
      case 'REJECTED':
        return { title: 'La API rechazó el pedido', detail: API_REASONS[error.message] ?? error.message, offline: false };
      case 'UNEXPECTED':
        return { title: 'Respuesta inesperada', detail: error.message, offline: false };
    }
  }
  return { title: 'Algo salió mal', detail: error instanceof Error ? error.message : 'Error desconocido', offline: false };
}
