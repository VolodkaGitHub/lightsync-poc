import { EMPTY_OBSERVATION } from '@lightsync/contracts';
import type { Observation, ResearchSession } from '@lightsync/contracts';
import {
  cleanParticipant,
  computeMetrics,
  evaluateSuccess,
  mergeObservation,
  ResearchError,
  sanitizeAnswers,
  sanitizeEvents,
  summarize,
  toView,
} from './research.model';

const T0 = '2026-12-05T09:00:00.000Z';
const at = (sec: number) => new Date(Date.parse(T0) + sec * 1000).toISOString();

function session(id: string, observation: Partial<Observation> = {}, extra: Partial<ResearchSession> = {}): ResearchSession {
  return {
    id,
    participant: `Учасник ${id}`,
    scenario: 'signal',
    device: 'mobile',
    status: 'finished',
    excluded: false,
    createdAt: '2026-12-05T08:59:50.000Z',
    finishedAt: at(200),
    events: [
      { type: 'session_started', at: at(0) },
      { type: 'address_searched', at: at(10) },
      { type: 'address_searched', at: at(14) },
      { type: 'setup_completed', at: at(40) },
      { type: 'signal_viewed', at: at(45) },
      { type: 'conflict_opened', at: at(60) },
      { type: 'plan_viewed', at: at(61) },
      { type: 'action_toggled', at: at(70), meta: { done: true } },
      { type: 'action_toggled', at: at(75), meta: { done: false } },
      { type: 'task_finished', at: at(120) },
    ],
    observation: { ...EMPTY_OBSERVATION, ...observation },
    answers: null,
    ...extra,
  };
}

const ok: Partial<Observation> = { identifiedClass: true, identifiedTime: true, namedAction: true, neededHelp: false };

describe('computeMetrics', () => {
  it('measures times from the participant start event', () => {
    expect(computeMetrics(session('1'))).toEqual({
      timeToSetupSec: 40,
      timeToSignalSec: 45,
      timeToPlanSec: 61,
      totalSec: 120,
      addressSearches: 2,
      conflictsOpened: 1,
      actionsChecked: 1,
    });
  });

  it('falls back to createdAt and returns nulls for missing steps', () => {
    const s = session('2', {}, { events: [{ type: 'setup_started', at: '2026-12-05T09:00:00.000Z' }] });
    const m = computeMetrics(s);
    expect(m.timeToSignalSec).toBeNull();
    expect(m.totalSec).toBe(10);
  });
});

describe('evaluateSuccess', () => {
  it('needs the class, an action and no help', () => {
    expect(evaluateSuccess({ ...EMPTY_OBSERVATION, ...ok })).toBe(true);
    expect(evaluateSuccess({ ...EMPTY_OBSERVATION, ...ok, neededHelp: true })).toBe(false);
    expect(evaluateSuccess({ ...EMPTY_OBSERVATION, ...ok, namedAction: false })).toBe(false);
    expect(evaluateSuccess({ ...EMPTY_OBSERVATION, ...ok, identifiedClass: null })).toBeNull();
  });
});

describe('summarize', () => {
  it('waits for at least 3 evaluated participants', () => {
    const s = summarize([session('1', ok), session('2', ok), session('3')], 0.75);
    expect(s).toMatchObject({ sessions: 3, evaluated: 2, successes: 2, met: null });
  });

  it('applies the 4 of 5 criterion', () => {
    const four = [session('1', ok), session('2', ok), session('3', ok), session('4', ok), session('5', { ...ok, neededHelp: true })];
    expect(summarize(four, 0.75)).toMatchObject({ evaluated: 5, successes: 4, required: 4, met: true, medianTimeToSignalSec: 45, medianTimeToPlanSec: 61 });
    const three = [...four.slice(0, 3), session('4', { ...ok, namedAction: false }), session('5', { ...ok, neededHelp: true })];
    expect(summarize(three, 0.75)).toMatchObject({ successes: 3, required: 4, met: false });
  });

  it('uses 3 of 4 when only four people were tested', () => {
    const s = summarize([session('1', ok), session('2', ok), session('3', ok), session('4', { ...ok, neededHelp: true })], 0.75);
    expect(s).toMatchObject({ evaluated: 4, required: 3, met: true });
  });

  it('ignores excluded pilot runs and baseline sessions', () => {
    const s = summarize([session('1', ok, { excluded: true }), session('2', ok, { scenario: 'baseline' }), session('3', ok)], 0.75);
    expect(s).toMatchObject({ sessions: 1, evaluated: 1 });
  });

  it('computes an even median as the rounded mean', () => {
    const late = session('2', ok);
    late.events = late.events.map((e) => (e.type === 'signal_viewed' ? { ...e, at: at(50) } : e));
    expect(summarize([session('1', ok), late], 0.75).medianTimeToSignalSec).toBe(48);
  });
});

describe('sanitizeEvents', () => {
  it('keeps known events and primitive meta values', () => {
    const [e] = sanitizeEvents([{ type: 'address_selected', at: T0, meta: { queue: '1.1', ok: true, n: 2, bad: { x: 1 } } }]);
    expect(e).toEqual({ type: 'address_selected', at: T0, meta: { queue: '1.1', ok: true, n: 2 } });
  });

  it('rejects unknown types, bad times and non-arrays', () => {
    expect(() => sanitizeEvents([{ type: 'hack', at: T0 }])).toThrow(ResearchError);
    expect(() => sanitizeEvents([{ type: 'plan_viewed', at: 'yesterday' }])).toThrow('Некоректний час');
    expect(() => sanitizeEvents('nope')).toThrow('масивом');
    expect(() => sanitizeEvents(Array.from({ length: 201 }, () => ({ type: 'plan_viewed', at: T0 })))).toThrow('Забагато');
  });
});

describe('sanitizeAnswers', () => {
  const now = new Date('2026-12-05T10:00:00Z');

  it('trims texts, keeps the rating and stamps the time', () => {
    expect(sanitizeAnswers({ affectedClass: '  лаба о 10:05 ', action: 'зарядити ноут до 9:30', usefulness: 5 }, now)).toEqual({
      affectedClass: 'лаба о 10:05',
      outageTime: '',
      action: 'зарядити ноут до 9:30',
      difficulties: '',
      usefulness: 5,
      submittedAt: '2026-12-05T10:00:00.000Z',
    });
    expect(sanitizeAnswers({ outageTime: 'x'.repeat(600) }, now).outageTime).toHaveLength(500);
  });

  it('rejects empty answers, wrong types and ratings outside 1-5', () => {
    expect(() => sanitizeAnswers({ difficulties: 'нічого' }, now)).toThrow('хоча б на одне');
    expect(() => sanitizeAnswers(null, now)).toThrow('Порожні');
    expect(() => sanitizeAnswers({ action: 5 }, now)).toThrow('текстом');
    expect(() => sanitizeAnswers({ action: 'так', usefulness: 7 }, now)).toThrow('від 1 до 5');
    expect(() => sanitizeAnswers({ action: 'так', usefulness: 2.5 }, now)).toThrow('від 1 до 5');
  });

  it('normalizes sessions stored before answers existed', () => {
    const old = session('old') as Partial<ResearchSession>;
    delete old.answers;
    expect(toView(old as ResearchSession).answers).toBeNull();
  });
});

describe('mergeObservation and participant labels', () => {
  it('merges partial observations', () => {
    const merged = mergeObservation(EMPTY_OBSERVATION, { identifiedClass: true, quote: '«Лабу о 10:05 зачепить»' });
    expect(merged).toMatchObject({ identifiedClass: true, namedAction: null, quote: '«Лабу о 10:05 зачепить»' });
    expect(mergeObservation(merged, { identifiedClass: null }).identifiedClass).toBeNull();
  });

  it('validates observation fields', () => {
    expect(() => mergeObservation(EMPTY_OBSERVATION, { neededHelp: 'yes' })).toThrow('так/ні');
    expect(() => mergeObservation(EMPTY_OBSERVATION, { notes: 5 })).toThrow('текстом');
    expect(() => mergeObservation(EMPTY_OBSERVATION, null)).toThrow('Порожнє');
  });

  it('accepts short anonymous labels only', () => {
    expect(cleanParticipant('  Учасник   3 ')).toBe('Учасник 3');
    expect(() => cleanParticipant('')).toThrow(ResearchError);
    expect(() => cleanParticipant('x'.repeat(41))).toThrow(ResearchError);
  });
});
