import { ServiceUnreachableError, toServiceStatus, type HealthRepository, type HealthSnapshot } from '@/domain';
import type { HttpClient } from '../http/http-client';

export class HttpHealthRepository implements HealthRepository {
  constructor(private readonly http: HttpClient) {}

  async check(signal?: AbortSignal): Promise<HealthSnapshot> {
    const started = performance.now();
    try {
      // Actuator responde 200 (UP) o 503 (DOWN) con { status }.
      const res = await this.http.get('/actuator/health', signal);
      const status = res.body && typeof res.body === 'object' && 'status' in res.body ? res.body.status : undefined;
      return {
        status: toServiceStatus(status),
        latencyMs: Math.round(performance.now() - started),
        checkedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof ServiceUnreachableError) {
        return { status: 'UNREACHABLE', latencyMs: null, checkedAt: new Date() };
      }
      throw error;
    }
  }
}
