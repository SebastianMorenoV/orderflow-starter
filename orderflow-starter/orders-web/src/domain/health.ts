/** UP/DOWN vienen de Spring Actuator; UNREACHABLE = la API no respondió. */
export type ServiceStatus = 'UP' | 'DOWN' | 'OUT_OF_SERVICE' | 'UNKNOWN' | 'UNREACHABLE';

export interface HealthSnapshot {
  readonly status: ServiceStatus;
  readonly latencyMs: number | null;
  readonly checkedAt: Date;
}

export function isOperational(snapshot: HealthSnapshot | undefined): boolean {
  return snapshot?.status === 'UP';
}

export function toServiceStatus(value: unknown): ServiceStatus {
  return value === 'UP' || value === 'DOWN' || value === 'OUT_OF_SERVICE' ? value : 'UNKNOWN';
}
