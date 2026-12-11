import type { Repositories } from '@/domain';
import { HttpClient } from './http/http-client';
import { HttpHealthRepository } from './health/http-health-repository';
import { HttpOrderRepository } from './orders/http-order-repository';

/** Fábrica de adaptadores HTTP. VITE_API_BASE_URL permite apuntar a otra API (vacío = proxy de Vite). */
export function createHttpRepositories(baseUrl: string = import.meta.env.VITE_API_BASE_URL ?? ''): Repositories {
  const http = new HttpClient(baseUrl.replace(/\/$/, ''));
  return { orders: new HttpOrderRepository(http), health: new HttpHealthRepository(http) };
}
