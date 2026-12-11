import type { HealthSnapshot } from './health';
import type { NewOrder, Order } from './order';

/** Puertos que la infraestructura debe implementar. */
export interface OrderRepository {
  list(signal?: AbortSignal): Promise<Order[]>;
  /** Lanza OrderNotFoundError si no existe. */
  findById(id: number, signal?: AbortSignal): Promise<Order>;
  /** Lanza OrderRejectedError si la API rechaza el pedido. */
  create(order: NewOrder): Promise<Order>;
}

export interface HealthRepository {
  check(signal?: AbortSignal): Promise<HealthSnapshot>;
}

export interface Repositories {
  readonly orders: OrderRepository;
  readonly health: HealthRepository;
}
