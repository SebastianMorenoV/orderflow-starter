import { ServiceUnreachableError } from '@/domain';

export interface HttpResponse {
  readonly status: number;
  readonly ok: boolean;
  /** JSON parseado si la respuesta es JSON; si no, el texto plano. */
  readonly body: unknown;
}

interface RequestOptions {
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

/**
 * Cliente HTTP mínimo sobre fetch. Rutas relativas por defecto: en desarrollo
 * el proxy de Vite redirige /api y /actuator a orders-api (sin CORS).
 */
export class HttpClient {
  constructor(
    private readonly baseUrl = '',
    private readonly timeoutMs = 8_000,
  ) {}

  get(path: string, signal?: AbortSignal): Promise<HttpResponse> {
    return this.request('GET', path, { signal });
  }

  post(path: string, body: unknown, signal?: AbortSignal): Promise<HttpResponse> {
    return this.request('POST', path, { body, signal });
  }

  private async request(method: string, path: string, { body, signal }: RequestOptions): Promise<HttpResponse> {
    const timeout = AbortSignal.timeout(this.timeoutMs);
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { Accept: 'application/json, text/plain', ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch (error) {
      // Cancelación explícita de TanStack Query: se propaga tal cual.
      if (signal?.aborted) throw error;
      throw new ServiceUnreachableError();
    }

    // El proxy de Vite responde 5xx sin cuerpo cuando el backend no está levantado.
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      const text = await response.text();
      if (!text || !text.trim().startsWith('{')) throw new ServiceUnreachableError();
      return { status: response.status, ok: false, body: safeJson(text) };
    }

    const text = await response.text();
    const isJson = response.headers.get('content-type')?.includes('json') ?? false;
    return { status: response.status, ok: response.ok, body: isJson ? safeJson(text) : text };
  }
}

function safeJson(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
