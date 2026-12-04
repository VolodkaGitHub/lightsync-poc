import { BadGatewayException, GatewayTimeoutException, HttpException } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
import { DEFAULT_PORTS } from '@lightsync/contracts';
import type { ServiceName } from '@lightsync/contracts';

export const CLIENTS: Record<ServiceName, string> = {
  outage: 'OUTAGE_SERVICE',
  schedule: 'SCHEDULE_SERVICE',
  planner: 'PLANNER_SERVICE',
  research: 'RESEARCH_SERVICE',
};

/** Where a microservice listens, e.g. OUTAGE_HOST / OUTAGE_PORT. */
export function endpoint(name: ServiceName, env: NodeJS.ProcessEnv = process.env): { host: string; port: number } {
  const key = name.toUpperCase();
  return { host: env[`${key}_HOST`] ?? '127.0.0.1', port: Number(env[`${key}_PORT`] ?? DEFAULT_PORTS[name]) };
}

export function toHttpError(error: unknown): HttpException {
  if (error instanceof HttpException) return error;
  if (error instanceof TimeoutError) return new GatewayTimeoutException('Сервіс не відповів вчасно');
  const payload = error as { status?: unknown; message?: unknown } | null;
  if (payload && typeof payload.status === 'number' && payload.status >= 400 && payload.status < 600) {
    return new HttpException(typeof payload.message === 'string' ? payload.message : 'Помилка сервісу', payload.status);
  }
  return new BadGatewayException('Сервіс тимчасово недоступний');
}

export async function rpc<T>(client: ClientProxy, pattern: string, payload: unknown, ms = Number(process.env.RPC_TIMEOUT_MS ?? 5000)): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, payload ?? {}).pipe(timeout(ms)));
  } catch (error) {
    throw toHttpError(error);
  }
}
