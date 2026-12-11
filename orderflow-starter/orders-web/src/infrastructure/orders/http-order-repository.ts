import {
  fromCents,
  OrderNotFoundError,
  OrderRejectedError,
  UnexpectedResponseError,
  type NewOrder,
  type Order,
  type OrderRepository,
} from '@/domain';
import type { HttpClient, HttpResponse } from '../http/http-client';
import { toOrder } from './order-dto';

const ORDERS_PATH = '/api/orders';

export class HttpOrderRepository implements OrderRepository {
  constructor(private readonly http: HttpClient) {}

  async list(signal?: AbortSignal): Promise<Order[]> {
    const res = await this.http.get(ORDERS_PATH, signal);
    if (!res.ok || !Array.isArray(res.body)) throw unexpected(res);
    return res.body.map(toOrder);
  }

  async findById(id: number, signal?: AbortSignal): Promise<Order> {
    const res = await this.http.get(`${ORDERS_PATH}/${encodeURIComponent(id)}`, signal);
    if (res.status === 404) throw new OrderNotFoundError(id);
    // Imágenes de orders-api compiladas sin `-parameters` responden 500 en GET /{id}
    // ("Name for argument of type [long] not specified"). El pom.xml actual ya lo corrige;
    // este respaldo mantiene el detalle funcional contra versiones anteriores.
    if (res.status >= 500) return this.findInList(id, signal);
    if (!res.ok) throw unexpected(res);
    return toOrder(res.body);
  }

  private async findInList(id: number, signal?: AbortSignal): Promise<Order> {
    const found = (await this.list(signal)).find((o) => o.id === id);
    if (!found) throw new OrderNotFoundError(id);
    return found;
  }

  async create(order: NewOrder): Promise<Order> {
    const res = await this.http.post(ORDERS_PATH, {
      customerId: order.customerId,
      total: fromCents(order.totalCents),
    });
    if (res.status === 400) throw new OrderRejectedError(reasonFrom(res.body));
    if (res.status !== 201 && !res.ok) throw unexpected(res);
    return toOrder(res.body);
  }
}

/** OrderController devuelve el mensaje de IllegalArgumentException como texto plano. */
function reasonFrom(body: unknown): string {
  if (typeof body === 'string' && body.trim()) return body.trim();
  if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') return body.message;
  return 'Solicitud inválida';
}

function unexpected(res: HttpResponse): UnexpectedResponseError {
  return new UnexpectedResponseError(res.status);
}
