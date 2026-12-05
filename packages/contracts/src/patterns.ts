/** Message patterns of the TCP microservices. The gateway is the only HTTP entry point. */
export const PATTERNS = {
  health: 'health.ping',
  outage: {
    searchAddresses: 'outage.addresses.search',
    getAddress: 'outage.addresses.get',
    day: 'outage.day',
    queueDay: 'outage.queue.day',
    alerts: 'outage.alerts.day',
  },
  schedule: {
    groups: 'schedule.groups.list',
    group: 'schedule.groups.get',
    day: 'schedule.day',
    week: 'schedule.week',
  },
  planner: {
    plan: 'planner.plan',
    points: 'planner.points.nearby',
  },
  research: {
    create: 'research.sessions.create',
    list: 'research.sessions.list',
    get: 'research.sessions.get',
    appendEvents: 'research.events.append',
    observe: 'research.sessions.observe',
    answer: 'research.sessions.answer',
    finish: 'research.sessions.finish',
    exclude: 'research.sessions.exclude',
    summary: 'research.summary',
  },
} as const;

export const DEFAULT_PORTS = {
  gateway: 4000,
  outage: 4101,
  schedule: 4102,
  planner: 4103,
  research: 4104,
} as const;

export type ServiceName = 'outage' | 'schedule' | 'planner' | 'research';
export const SERVICE_NAMES: ServiceName[] = ['outage', 'schedule', 'planner', 'research'];

/** Error payload that microservices send through RpcException. */
export interface RpcErrorPayload {
  status: number;
  message: string;
}
