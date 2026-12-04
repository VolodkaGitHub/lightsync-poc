import { Injectable } from '@nestjs/common';
import { isHHMM, isISODate, isQueueId, toMinutes } from '@lightsync/contracts';
import type { DayPlan, NearbyPoint, PlanInput } from '@lightsync/contracts';
import { POWER_POINTS } from './data/power-points';
import { byDistance } from './geo';
import { buildPlan } from './planner';

export class PlannerInputError extends Error {}

function assertRange(range: { start: unknown; end: unknown }, what: string) {
  if (!isHHMM(range.start) || !isHHMM(range.end) || toMinutes(range.end) <= toMinutes(range.start)) {
    throw new PlannerInputError(`Некоректний інтервал (${what})`);
  }
}

export function validatePlanInput(input: PlanInput): void {
  if (!input || typeof input !== 'object') throw new PlannerInputError('Порожній запит');
  if (!isISODate(input.date)) throw new PlannerInputError('Некоректна дата');
  if (!isQueueId(input.homeQueue) || !isQueueId(input.campusQueue)) throw new PlannerInputError('Некоректна черга');
  for (const list of [input.classes, input.homeWindows, input.campusWindows]) {
    if (!Array.isArray(list)) throw new PlannerInputError('Очікувалися масиви пар і відключень');
  }
  input.classes.forEach((c) => assertRange(c, `пара ${c.title}`));
  [...input.homeWindows, ...input.campusWindows].forEach((w) => assertRange(w, 'відключення'));
  (input.alerts ?? []).forEach((a) => assertRange(a, 'тривога'));
}

@Injectable()
export class PlannerService {
  plan(input: PlanInput): DayPlan {
    validatePlanInput(input);
    return buildPlan(input, POWER_POINTS);
  }

  nearby(lat: number, lng: number, limit = 5): NearbyPoint[] {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new PlannerInputError('Некоректні координати');
    }
    const max = Math.min(Math.max(1, Math.floor(limit) || 5), POWER_POINTS.length);
    return byDistance(POWER_POINTS, { lat, lng }).slice(0, max);
  }
}
