import { fromMinutes, overlap, toInterval, toMinutes } from '@lightsync/contracts';
import type {
  AirAlert,
  ClassSession,
  Conflict,
  ConflictCause,
  DayPlan,
  HHMM,
  MinuteInterval,
  NearbyPoint,
  OutageWindow,
  PlaceKind,
  PlanAction,
  PlanInput,
  PowerPoint,
  Severity,
  SignalPreview,
} from '@lightsync/contracts';
import { byDistance, isOpenDuring } from './geo';

/** Nothing is due and no push is sent before 07:00: such items move to the evening before. */
export const QUIET_UNTIL = 7 * 60;
export const EVENING_BEFORE: HHMM = '21:00';
export const DEFAULT_LEAD_MINUTES = 180;
const MAX_WALK_MINUTES = 30;

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2 };

export function due(minutes: number): Pick<PlanAction, 'dueAt' | 'dueDay'> {
  return minutes < QUIET_UNTIL ? { dueAt: EVENING_BEFORE, dueDay: 'previous' } : { dueAt: fromMinutes(minutes), dueDay: 'same' };
}

function severityOf(cls: ClassSession, cause: ConflictCause, place: PlaceKind, coverage: number): Severity {
  if (cause === 'alert') return place === 'campus' ? 'high' : 'medium';
  if (place === 'home') return coverage >= 0.5 || cls.kind === 'test' ? 'critical' : 'high';
  return cls.kind === 'lab' || cls.kind === 'test' ? 'high' : 'medium';
}

function headlineOf(c: Omit<Conflict, 'headline'>): string {
  const title = `«${c.classTitle}»`;
  if (c.cause === 'alert') return `Можлива повітряна тривога ${c.windowStart}-${c.windowEnd} під час пари ${title}`;
  if (c.place === 'campus') return `У корпусі не буде світла ${c.windowStart}-${c.windowEnd} під час пари ${title} о ${c.classStart}`;
  if (c.startsDuringClass) return `Світло зникне о ${c.windowStart}, посеред пари ${title} (${c.classStart}-${c.classEnd})`;
  return `Пара ${title} о ${c.classStart} потрапляє у відключення ${c.windowStart}-${c.windowEnd}`;
}

function makeConflict(
  cls: ClassSession,
  cause: ConflictCause,
  place: PlaceKind,
  window: { start: HHMM; end: HHMM },
  ov: MinuteInterval,
): Conflict {
  const duration = toMinutes(cls.end) - toMinutes(cls.start);
  const overlapMinutes = ov.end - ov.start;
  const coverage = Math.round((overlapMinutes / duration) * 100) / 100;
  const base = {
    id: `${cls.id}:${cause}:${window.start}`,
    classId: cls.id,
    classTitle: cls.title,
    classStart: cls.start,
    classEnd: cls.end,
    classKind: cls.kind,
    classFormat: cls.format,
    cause,
    place,
    windowStart: window.start,
    windowEnd: window.end,
    overlapStart: fromMinutes(ov.start),
    overlapEnd: fromMinutes(ov.end),
    overlapMinutes,
    coverage,
    startsDuringClass: toMinutes(window.start) > toMinutes(cls.start),
    severity: severityOf(cls, cause, place, coverage),
  };
  return { ...base, headline: headlineOf(base) };
}

/** Online classes are at risk from outages at home, offline classes from outages on campus. */
export function detectConflicts(
  classes: ClassSession[],
  homeWindows: OutageWindow[],
  campusWindows: OutageWindow[],
  alerts: AirAlert[] = [],
): Conflict[] {
  const conflicts: Conflict[] = [];
  const sorted = [...classes].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  for (const cls of sorted) {
    const lesson = toInterval(cls);
    const place: PlaceKind = cls.format === 'online' ? 'home' : 'campus';
    for (const w of place === 'home' ? homeWindows : campusWindows) {
      const ov = overlap(lesson, toInterval(w));
      if (ov) conflicts.push(makeConflict(cls, 'outage', place, w, ov));
    }
    for (const a of alerts) {
      const ov = overlap(lesson, toInterval(a));
      if (ov) conflicts.push(makeConflict(cls, 'alert', place, a, ov));
    }
  }
  return conflicts;
}

/** When the risk of a conflict starts for the student: the outage start or the class start, whichever is earlier. */
export function riskStart(c: Conflict): number {
  return Math.min(toMinutes(c.windowStart), toMinutes(c.classStart));
}

function byClass(conflicts: Conflict[]): Map<string, Conflict[]> {
  const map = new Map<string, Conflict[]>();
  for (const c of conflicts) map.set(c.classId, [...(map.get(c.classId) ?? []), c]);
  return map;
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function notifyTemplate(groupName: string, c: Conflict): string {
  return (
    `Добрий день! Я з групи ${groupName}. За графіком у мене не буде світла ${c.windowStart}-${c.windowEnd}, ` +
    `тому під час пари «${c.classTitle}» (${c.classStart}) зв'язок може зникнути. ` +
    'Матеріали я завантажу заздалегідь і підключуся з мобільного інтернету. Дякую за розуміння!'
  );
}

export function pickPoint(points: PowerPoint[], home: { lat: number; lng: number }, start: HHMM, end: HHMM): NearbyPoint | null {
  return byDistance(points, home).find((p) => isOpenDuring(p, start, end) && p.walkMinutes <= MAX_WALK_MINUTES) ?? null;
}

export function buildActions(conflicts: Conflict[], input: PlanInput, points: PowerPoint[]): PlanAction[] {
  const actions: Array<PlanAction & { sortKey: number }> = [];
  const add = (action: Omit<PlanAction, 'dueAt' | 'dueDay'>, dueMinutes: number) => {
    const d = due(dueMinutes);
    actions.push({ ...action, ...d, sortKey: d.dueDay === 'previous' ? -1 : dueMinutes });
  };

  const home = conflicts.filter((c) => c.cause === 'outage' && c.place === 'home');
  const campus = conflicts.filter((c) => c.cause === 'outage' && c.place === 'campus');
  const alerts = conflicts.filter((c) => c.cause === 'alert');

  if (home.length > 0) {
    const windows = unique(home.map((c) => `${c.windowStart}-${c.windowEnd}`));
    add(
      {
        id: 'charge-home',
        kind: 'charge',
        title: 'Заряди ноутбук і павербанк',
        detail: `Світла вдома не буде ${windows.join(', ')}`,
        conflictIds: home.map((c) => c.id),
      },
      Math.min(...home.map(riskStart)) - 30,
    );

    for (const [classId, list] of byClass(home)) {
      const first = list[0];
      add(
        {
          id: `download-${classId}`,
          kind: 'download',
          title: `Завантаж матеріали до пари «${first.classTitle}»`,
          detail: 'Презентацію, конспект і завдання, щоб працювати без домашнього інтернету',
          conflictIds: list.map((c) => c.id),
        },
        Math.min(...list.map(riskStart)) - 15,
      );
    }

    add(
      {
        id: 'connectivity',
        kind: 'connectivity',
        title: 'Перевір мобільний інтернет і роздачу з телефону',
        detail: 'Під час відключення домашній Wi-Fi не працюватиме',
        conflictIds: home.map((c) => c.id),
      },
      Math.min(...home.map((c) => toMinutes(c.classStart))) - 15,
    );

    const critical = home.filter((c) => c.severity === 'critical');
    if (critical.length > 0 && input.home) {
      const first = critical[0];
      const point = pickPoint(points, input.home, first.classStart, first.classEnd);
      if (point) {
        add(
          {
            id: 'move',
            kind: 'move',
            title: `Якщо зв'язок слабкий, працюй з точки з живленням: ${point.name}`,
            detail: `${point.address} · ${point.distanceKm} км, ~${point.walkMinutes} хв пішки · ${point.amenities.join(', ')}`,
            pointId: point.id,
            conflictIds: critical.map((c) => c.id),
          },
          toMinutes(first.classStart) - point.walkMinutes - 10,
        );
      }
    }

    for (const [classId, list] of byClass(home)) {
      const first = list[0];
      add(
        {
          id: `notify-${classId}`,
          kind: 'notify',
          title: "Попередь викладача про можливу втрату зв'язку",
          detail: `Пара «${first.classTitle}» о ${first.classStart}`,
          template: notifyTemplate(input.groupName, first),
          conflictIds: list.map((c) => c.id),
        },
        toMinutes(first.classStart) - 10,
      );
    }
  }

  if (campus.length > 0) {
    const windows = unique(campus.map((c) => `${c.windowStart}-${c.windowEnd}`));
    add(
      {
        id: 'charge-campus',
        kind: 'charge',
        title: 'Візьми на пару заряджений ноутбук і павербанк',
        detail: `У корпусі не буде світла ${windows.join(', ')}`,
        conflictIds: campus.map((c) => c.id),
      },
      Math.min(...campus.map((c) => toMinutes(c.classStart))) - 60,
    );
    for (const [classId, list] of byClass(campus)) {
      const first = list[0];
      if (first.classKind !== 'lab' && first.classKind !== 'test') continue;
      add(
        {
          id: `check-${classId}`,
          kind: 'check',
          title: `Уточни в старости, чи «${first.classTitle}» відбудеться за планом`,
          detail: "Заняття з комп'ютерами може перейти в онлайн або на інший час",
          conflictIds: list.map((c) => c.id),
        },
        toMinutes(first.classStart) - 90,
      );
    }
  }

  for (const c of alerts) {
    add(
      {
        id: `alert-${c.classId}`,
        kind: 'check',
        title: `Під час тривоги пара «${c.classTitle}» може перейти в онлайн`,
        detail: `Тривога очікується ${c.windowStart}-${c.windowEnd}: тримай телефон зарядженим, а матеріали під рукою`,
        conflictIds: [c.id],
      },
      toMinutes(c.windowStart) - 15,
    );
  }

  return actions
    .sort((a, b) => a.sortKey - b.sortKey || a.id.localeCompare(b.id))
    .map(({ sortKey: _sortKey, ...action }) => action);
}

function pluralPairs(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'пара';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'пари';
  return 'пар';
}

export function buildSignal(conflicts: Conflict[], actions: PlanAction[], leadMinutes = DEFAULT_LEAD_MINUTES): SignalPreview | null {
  if (conflicts.length === 0) return null;
  const primary = [...conflicts].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || riskStart(a) - riskStart(b),
  )[0];

  const send = Math.min(...conflicts.map(riskStart)) - leadMinutes;
  const when = send < QUIET_UNTIL ? { sendAt: EVENING_BEFORE, sendDay: 'previous' as const } : { sendAt: fromMinutes(send), sendDay: 'same' as const };

  let body =
    primary.cause === 'outage' && primary.place === 'home' && !primary.startsDuringClass
      ? `Пара «${primary.classTitle}» о ${primary.classStart} збігається з відключенням ${primary.windowStart}-${primary.windowEnd}.`
      : `${primary.headline}.`;

  const firstAction = actions.find((a) => a.conflictIds.includes(primary.id));
  if (firstAction) {
    const deadline = firstAction.dueDay === 'previous' ? 'звечора' : `до ${firstAction.dueAt}`;
    body += ` ${firstAction.title} ${deadline}.`;
  }

  const others = new Set(conflicts.map((c) => c.classId)).size - 1;
  if (others > 0) body += ` Ще ${others} ${pluralPairs(others)} під загрозою.`;

  return {
    ...when,
    title: primary.severity === 'critical' ? 'Пара під загрозою' : 'Перевір план на день',
    body,
  };
}

export function buildPlan(input: PlanInput, points: PowerPoint[], now: Date = new Date()): DayPlan {
  const alerts = input.alerts ?? [];
  const conflicts = detectConflicts(input.classes, input.homeWindows, input.campusWindows, alerts).sort(
    (a, b) => riskStart(a) - riskStart(b) || SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity],
  );
  const actions = buildActions(conflicts, input, points);
  return {
    date: input.date,
    homeQueue: input.homeQueue,
    campusQueue: input.campusQueue,
    classes: [...input.classes].sort((a, b) => toMinutes(a.start) - toMinutes(b.start)),
    outages: { home: input.homeWindows, campus: input.campusWindows },
    alerts,
    conflicts,
    actions,
    signal: buildSignal(conflicts, actions, input.leadMinutes ?? DEFAULT_LEAD_MINUTES),
    nearbyPoints: input.home ? byDistance(points, input.home).slice(0, 3) : [],
    generatedAt: now.toISOString(),
  };
}
