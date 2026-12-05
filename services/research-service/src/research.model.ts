import { EMPTY_OBSERVATION, RESEARCH_EVENT_TYPES } from '@lightsync/contracts';
import type {
  Observation,
  ParticipantAnswers,
  ResearchEvent,
  ResearchEventType,
  ResearchSession,
  ResearchSummary,
  SessionMetrics,
  SessionView,
} from '@lightsync/contracts';

export const MAX_EVENTS_PER_REQUEST = 200;
export const MAX_EVENTS_PER_SESSION = 1000;
const MAX_TEXT = 2000;
const MAX_META_KEYS = 12;

export class ResearchError extends Error {
  constructor(
    readonly status: 400 | 404 | 409,
    message: string,
  ) {
    super(message);
  }
}

function seconds(fromMs: number, at: string | undefined | null): number | null {
  if (!at) return null;
  const ms = Date.parse(at);
  return Number.isFinite(ms) ? Math.max(0, Math.round((ms - fromMs) / 1000)) : null;
}

/** Time from the participant's own "session_started" event, so device clock skew does not matter. */
export function computeMetrics(session: ResearchSession): SessionMetrics {
  const first = (type: ResearchEventType) => session.events.find((e) => e.type === type);
  const count = (type: ResearchEventType) => session.events.filter((e) => e.type === type).length;
  const started = first('session_started')?.at ?? session.createdAt;
  const t0 = Date.parse(started);
  const lastEvent = session.events.length > 0 ? session.events[session.events.length - 1].at : null;

  return {
    timeToSetupSec: seconds(t0, first('setup_completed')?.at),
    timeToSignalSec: seconds(t0, first('signal_viewed')?.at),
    timeToPlanSec: seconds(t0, first('plan_viewed')?.at),
    totalSec: seconds(t0, first('task_finished')?.at ?? lastEvent),
    addressSearches: count('address_searched'),
    conflictsOpened: count('conflict_opened'),
    actionsChecked: session.events.filter((e) => e.type === 'action_toggled' && e.meta?.done === true).length,
  };
}

/** Success = names the class at risk and a preparatory action, without hints from the facilitator. */
export function evaluateSuccess(o: Observation): boolean | null {
  if (o.identifiedClass === null || o.namedAction === null || o.neededHelp === null) return null;
  return o.identifiedClass && o.namedAction && !o.neededHelp;
}

export function toView(session: ResearchSession): SessionView {
  // Sessions stored before answers existed have no such field.
  return { ...session, answers: session.answers ?? null, metrics: computeMetrics(session), success: evaluateSuccess(session.observation) };
}

const MAX_ANSWER = 500;

export function sanitizeAnswers(input: unknown, now: Date = new Date()): ParticipantAnswers {
  if (!input || typeof input !== 'object') throw new ResearchError(400, 'Порожні відповіді');
  const a = input as Record<string, unknown>;
  const text = (key: string) => {
    const value = a[key];
    if (value === undefined || value === null) return '';
    if (typeof value !== 'string') throw new ResearchError(400, `Поле ${key} має бути текстом`);
    return value.trim().slice(0, MAX_ANSWER);
  };
  const answers = {
    affectedClass: text('affectedClass'),
    outageTime: text('outageTime'),
    action: text('action'),
    difficulties: text('difficulties'),
  };
  if (!answers.affectedClass && !answers.outageTime && !answers.action) throw new ResearchError(400, 'Дайте відповідь хоча б на одне питання');
  const u = a.usefulness;
  if (u !== undefined && u !== null && !(Number.isInteger(u) && (u as number) >= 1 && (u as number) <= 5)) {
    throw new ResearchError(400, 'Оцінка корисності має бути від 1 до 5');
  }
  return { ...answers, usefulness: typeof u === 'number' ? u : null, submittedAt: now.toISOString() };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function summarize(sessions: ResearchSession[], requiredShare: number): ResearchSummary {
  const relevant = sessions.filter((s) => !s.excluded && s.scenario === 'signal').map(toView);
  const evaluated = relevant.filter((v) => v.success !== null);
  const successes = evaluated.filter((v) => v.success).length;
  const required = Math.ceil(requiredShare * evaluated.length - 1e-9);
  return {
    sessions: relevant.length,
    evaluated: evaluated.length,
    successes,
    requiredShare,
    required,
    met: evaluated.length >= 3 ? successes >= required : null,
    medianTimeToSignalSec: median(evaluated.map((v) => v.metrics.timeToSignalSec).filter((v): v is number => v !== null)),
    medianTimeToPlanSec: median(evaluated.map((v) => v.metrics.timeToPlanSec).filter((v): v is number => v !== null)),
  };
}

export function sanitizeEvents(input: unknown): ResearchEvent[] {
  if (!Array.isArray(input)) throw new ResearchError(400, 'Події мають бути масивом');
  if (input.length > MAX_EVENTS_PER_REQUEST) throw new ResearchError(400, 'Забагато подій в одному запиті');
  return input.map((raw, i) => {
    const e = raw as Partial<ResearchEvent>;
    if (!e || !(RESEARCH_EVENT_TYPES as readonly string[]).includes(String(e.type))) {
      throw new ResearchError(400, `Невідомий тип події #${i}`);
    }
    if (typeof e.at !== 'string' || !Number.isFinite(Date.parse(e.at))) throw new ResearchError(400, `Некоректний час події #${i}`);
    const meta: ResearchEvent['meta'] = {};
    for (const [key, value] of Object.entries(e.meta ?? {}).slice(0, MAX_META_KEYS)) {
      if (value === null || typeof value === 'boolean' || typeof value === 'number') meta[key] = value;
      else if (typeof value === 'string') meta[key] = value.slice(0, 200);
    }
    return { type: e.type as ResearchEventType, at: new Date(e.at).toISOString(), ...(Object.keys(meta).length ? { meta } : {}) };
  });
}

export function mergeObservation(current: Observation, patch: unknown): Observation {
  if (!patch || typeof patch !== 'object') throw new ResearchError(400, 'Порожнє спостереження');
  const p = patch as Record<string, unknown>;
  const next: Observation = { ...EMPTY_OBSERVATION, ...current };
  for (const key of ['identifiedClass', 'identifiedTime', 'namedAction', 'neededHelp'] as const) {
    if (!(key in p)) continue;
    const value = p[key];
    if (value !== null && typeof value !== 'boolean') throw new ResearchError(400, `Поле ${key} має бути так/ні`);
    next[key] = value;
  }
  for (const key of ['quote', 'usability', 'notes'] as const) {
    if (!(key in p)) continue;
    if (typeof p[key] !== 'string') throw new ResearchError(400, `Поле ${key} має бути текстом`);
    next[key] = (p[key] as string).slice(0, MAX_TEXT);
  }
  return next;
}

export function cleanParticipant(value: unknown): string {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (text.length < 1 || text.length > 40) throw new ResearchError(400, 'Вкажіть мітку учасника до 40 символів, без імені та прізвища');
  return text;
}
