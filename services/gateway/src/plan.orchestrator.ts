import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { addDays, isISODate, isStudyDay, kyivNow, mondayOf, nextStudyDay, PATTERNS, toMinutes } from '@lightsync/contracts';
import type {
  AirAlert,
  CityAddress,
  ClassFormat,
  ClassSession,
  DayPlan,
  ISODate,
  OutageWindow,
  PlanInput,
  PlanRequestBody,
  PlanResponse,
  StudyGroup,
  WeekDaySummary,
} from '@lightsync/contracts';
import { CLIENTS, rpc } from './rpc';

/** After 15:00 the classes of today are mostly over, so the app looks at the next study day. */
const SWITCH_TO_NEXT_DAY_AT = 15 * 60;

export function defaultPlanDate(now: Date = new Date()): ISODate {
  const { date, time } = kyivNow(now);
  return isStudyDay(date) && toMinutes(time) < SWITCH_TO_NEXT_DAY_AT ? date : nextStudyDay(date);
}

export function applyOverrides(classes: ClassSession[], overrides?: Record<string, ClassFormat>): ClassSession[] {
  if (!overrides) return classes;
  return classes.map((c) => {
    const format = overrides[c.id];
    return format === 'online' || format === 'offline' ? { ...c, format } : c;
  });
}

@Injectable()
export class PlanOrchestrator {
  constructor(
    @Inject(CLIENTS.outage) private readonly outage: ClientProxy,
    @Inject(CLIENTS.schedule) private readonly schedule: ClientProxy,
    @Inject(CLIENTS.planner) private readonly planner: ClientProxy,
  ) {}

  async plan(body: PlanRequestBody): Promise<PlanResponse> {
    const date = body.date ?? defaultPlanDate();
    if (!isISODate(date)) throw new BadRequestException('Некоректна дата');

    const [home, group, classes] = await Promise.all([
      rpc<CityAddress>(this.outage, PATTERNS.outage.getAddress, { id: body.homeAddressId }),
      rpc<StudyGroup>(this.schedule, PATTERNS.schedule.group, { id: body.groupId }),
      rpc<ClassSession[]>(this.schedule, PATTERNS.schedule.day, { groupId: body.groupId, date }),
    ]);
    const campus = await rpc<CityAddress>(this.outage, PATTERNS.outage.getAddress, { id: group.campusAddressId });
    const [homeWindows, campusWindows, alerts] = await Promise.all([
      rpc<OutageWindow[]>(this.outage, PATTERNS.outage.queueDay, { queue: home.queue, date }),
      rpc<OutageWindow[]>(this.outage, PATTERNS.outage.queueDay, { queue: campus.queue, date }),
      rpc<AirAlert[]>(this.outage, PATTERNS.outage.alerts, { date, simulate: Boolean(body.simulateAlert) }),
    ]);

    const input: PlanInput = {
      date,
      groupName: group.name,
      homeQueue: home.queue,
      campusQueue: campus.queue,
      home: { lat: home.lat, lng: home.lng },
      classes: applyOverrides(classes, body.formatOverrides),
      homeWindows,
      campusWindows,
      alerts,
    };
    const plan = await rpc<DayPlan>(this.planner, PATTERNS.planner.plan, input);
    return { ...plan, context: { group, home, campus } };
  }

  async week(body: Omit<PlanRequestBody, 'date'> & { from?: ISODate }): Promise<WeekDaySummary[]> {
    const from = body.from ?? defaultPlanDate();
    if (!isISODate(from)) throw new BadRequestException('Некоректна дата');
    const monday = mondayOf(from);
    const days = [0, 1, 2, 3, 4].map((offset) => addDays(monday, offset));
    const plans = await Promise.all(days.map((date) => this.plan({ ...body, date })));
    return plans.map((p) => ({
      date: p.date,
      classes: p.classes.length,
      conflicts: new Set(p.conflicts.map((c) => c.classId)).size,
      critical: p.conflicts.filter((c) => c.severity === 'critical').length,
    }));
  }
}
