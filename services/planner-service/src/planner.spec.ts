import { RpcException } from '@nestjs/microservices';
import type { ClassFormat, ClassKind, ClassSession, OutageWindow, PlanInput } from '@lightsync/contracts';
import { POWER_POINTS } from './data/power-points';
import { distanceKm, isOpenDuring, walkMinutes } from './geo';
import { buildPlan, detectConflicts, due, pickPoint } from './planner';
import { PlannerController } from './planner.controller';
import { PlannerInputError, PlannerService } from './planner.service';

const DATE = '2026-12-07';
const HOME = { lat: 49.8512, lng: 23.9721 }; // вул. Шевченка, 120 (demo address, queue 1.1)

function lesson(id: string, start: string, end: string, format: ClassFormat = 'online', kind: ClassKind = 'lecture', title = `Предмет ${id}`): ClassSession {
  return { id, date: DATE, pair: 1, start, end, title, kind, format };
}

function off(start: string, end: string, queue: OutageWindow['queue'] = '1.1'): OutageWindow {
  return { queue, date: DATE, start, end, kind: 'scheduled' };
}

function input(over: Partial<PlanInput> = {}): PlanInput {
  return {
    date: DATE,
    groupName: 'ПЗІП-11',
    homeQueue: '1.1',
    campusQueue: '2.1',
    home: HOME,
    classes: [],
    homeWindows: [],
    campusWindows: [],
    ...over,
  };
}

const NOW = new Date('2026-12-05T10:00:00Z');

describe('buildPlan: test scenario (ПЗІП-11, Monday, queue 1.1)', () => {
  const plan = buildPlan(
    input({
      classes: [
        lesson('p1', '08:30', '09:50', 'online', 'lecture', 'Архітектура програмного забезпечення'),
        lesson('p2', '10:05', '11:25', 'online', 'lab', 'Архітектура програмного забезпечення'),
        lesson('p4', '13:15', '14:35', 'offline', 'practice', 'Інновації та підприємництво в ІПЗ'),
      ],
      homeWindows: [off('00:00', '02:00'), off('10:00', '14:00'), off('22:00', '24:00')],
      campusWindows: [off('08:00', '12:00', '2.1'), off('20:00', '24:00', '2.1')],
    }),
    POWER_POINTS,
    NOW,
  );

  it('finds exactly one critical conflict: the lab at 10:05', () => {
    expect(plan.conflicts).toHaveLength(1);
    expect(plan.conflicts[0]).toMatchObject({
      classId: 'p2',
      cause: 'outage',
      place: 'home',
      severity: 'critical',
      coverage: 1,
      overlapMinutes: 80,
      headline: 'Пара «Архітектура програмного забезпечення» о 10:05 потрапляє у відключення 10:00-14:00',
    });
  });

  it('asks to charge devices 30 minutes before the outage', () => {
    expect(plan.actions[0]).toMatchObject({ id: 'charge-home', title: 'Заряди ноутбук і павербанк', dueAt: '09:30', dueDay: 'same' });
    expect(plan.actions.map((a) => a.kind)).toEqual(['charge', 'download', 'connectivity', 'move', 'notify']);
  });

  it('suggests the nearest place with power that is open during the class', () => {
    const move = plan.actions.find((a) => a.kind === 'move');
    expect(move?.pointId).toBe('pt-shevchenka');
    expect(plan.nearbyPoints[0].id).toBe('pt-shevchenka');
    expect(plan.nearbyPoints).toHaveLength(3);
  });

  it('prepares a message for the teacher', () => {
    const notify = plan.actions.find((a) => a.kind === 'notify');
    expect(notify?.template).toContain('Я з групи ПЗІП-11');
    expect(notify?.template).toContain('10:00-14:00');
  });

  it('sends the signal 3 hours before the risk with a concrete action', () => {
    expect(plan.signal).toEqual({
      sendAt: '07:00',
      sendDay: 'same',
      title: 'Пара під загрозою',
      body: 'Пара «Архітектура програмного забезпечення» о 10:05 збігається з відключенням 10:00-14:00. Заряди ноутбук і павербанк до 09:30.',
    });
    expect(plan.generatedAt).toBe(NOW.toISOString());
  });
});

describe('detectConflicts', () => {
  it('ignores intervals that only touch', () => {
    expect(detectConflicts([lesson('a', '10:05', '11:25')], [off('08:00', '10:05'), off('11:25', '12:00')], [])).toEqual([]);
  });

  it('marks an outage that starts during the class', () => {
    const [c] = detectConflicts([lesson('a', '10:05', '11:25', 'online', 'lecture', 'Хмарні технології')], [off('10:50', '14:50')], []);
    expect(c).toMatchObject({ startsDuringClass: true, severity: 'high', overlapStart: '10:50', overlapEnd: '11:25', coverage: 0.44 });
    expect(c.headline).toBe('Світло зникне о 10:50, посеред пари «Хмарні технології» (10:05-11:25)');
    const [half] = detectConflicts([lesson('b', '10:05', '11:25')], [off('10:45', '14:45')], []);
    expect(half).toMatchObject({ coverage: 0.5, severity: 'critical' });
  });

  it('treats a test as critical even with a small overlap', () => {
    const [c] = detectConflicts([lesson('t', '13:15', '14:35', 'online', 'test')], [off('14:20', '18:20')], []);
    expect(c.severity).toBe('critical');
  });

  it('checks offline classes against the campus queue only', () => {
    const conflicts = detectConflicts(
      [lesson('lab', '10:05', '11:25', 'offline', 'lab'), lesson('lec', '11:40', '13:00', 'offline', 'lecture')],
      [off('09:00', '13:00')],
      [off('10:00', '12:00', '2.1')],
    );
    expect(conflicts.map((c) => [c.classId, c.place, c.severity])).toEqual([
      ['lab', 'campus', 'high'],
      ['lec', 'campus', 'medium'],
    ]);
    expect(conflicts[0].headline).toContain('У корпусі не буде світла 10:00-12:00');
  });

  it('adds air alert conflicts', () => {
    const conflicts = detectConflicts([lesson('a', '11:40', '13:00', 'offline')], [], [], [
      { id: 'al', date: DATE, start: '11:40', end: '12:25', region: 'Львівська область', simulated: true },
    ]);
    expect(conflicts[0]).toMatchObject({ cause: 'alert', severity: 'high', place: 'campus' });
    expect(conflicts[0].headline).toContain('Можлива повітряна тривога 11:40-12:25');
  });
});

describe('buildPlan: actions and signal', () => {
  it('returns an empty plan without conflicts', () => {
    const plan = buildPlan(input({ classes: [lesson('a', '10:05', '11:25')], homeWindows: [off('17:00', '21:00')] }), POWER_POINTS, NOW);
    expect(plan.conflicts).toEqual([]);
    expect(plan.actions).toEqual([]);
    expect(plan.signal).toBeNull();
  });

  it('merges charging into one action with the earliest deadline', () => {
    const plan = buildPlan(
      input({
        classes: [lesson('a', '10:05', '11:25'), lesson('b', '16:25', '17:45')],
        homeWindows: [off('10:00', '14:00'), off('16:00', '20:00')],
      }),
      POWER_POINTS,
      NOW,
    );
    const charge = plan.actions.filter((a) => a.kind === 'charge');
    expect(charge).toHaveLength(1);
    expect(charge[0]).toMatchObject({ dueAt: '09:30', detail: 'Світла вдома не буде 10:00-14:00, 16:00-20:00' });
    expect(plan.actions.filter((a) => a.kind === 'download')).toHaveLength(2);
    expect(plan.actions.filter((a) => a.kind === 'notify')).toHaveLength(2);
    expect(plan.signal?.body).toContain('Ще 1 пара під загрозою.');
  });

  it('moves early deadlines and the push to the evening before', () => {
    const plan = buildPlan(input({ classes: [lesson('a', '08:30', '09:50')], homeWindows: [off('06:00', '10:00')] }), POWER_POINTS, NOW);
    expect(plan.actions[0]).toMatchObject({ kind: 'charge', dueAt: '21:00', dueDay: 'previous' });
    expect(plan.signal).toMatchObject({ sendAt: '21:00', sendDay: 'previous' });
    expect(plan.signal?.body).toContain('звечора');
  });

  it('uses the headline when the outage starts during the class', () => {
    const plan = buildPlan(input({ classes: [lesson('a', '10:05', '11:25', 'online', 'lecture', 'ООП')] }), POWER_POINTS, NOW);
    expect(plan.signal).toBeNull();
    const partial = buildPlan(input({ classes: [lesson('a', '10:05', '11:25', 'online', 'lecture', 'ООП')], homeWindows: [off('11:00', '15:00')] }), POWER_POINTS, NOW);
    expect(partial.signal?.title).toBe('Перевір план на день');
    expect(partial.signal?.body.startsWith('Світло зникне о 11:00')).toBe(true);
  });

  it('pluralizes the number of other classes', () => {
    const plan = buildPlan(
      input({
        classes: [lesson('a', '10:05', '11:25'), lesson('b', '11:40', '13:00'), lesson('c', '13:15', '14:35')],
        homeWindows: [off('10:00', '14:00'), off('14:00', '18:00')],
      }),
      POWER_POINTS,
      NOW,
    );
    expect(plan.signal?.body).toContain('Ще 2 пари під загрозою.');
  });

  it('plans campus outages and alerts', () => {
    const plan = buildPlan(
      input({
        classes: [lesson('lab', '10:05', '11:25', 'offline', 'lab', 'Тестування ПЗ')],
        campusWindows: [off('10:00', '14:00', '2.1')],
        alerts: [{ id: 'al', date: DATE, start: '10:30', end: '11:10', region: 'Львівська область', simulated: true }],
      }),
      POWER_POINTS,
      NOW,
    );
    expect(plan.actions.map((a) => a.id)).toEqual(['check-lab', 'charge-campus', 'alert-lab']);
    expect(plan.actions[1].dueAt).toBe('09:05');
  });

  it('skips the move action when the home location is unknown', () => {
    const plan = buildPlan(input({ home: null, classes: [lesson('a', '10:05', '11:25')], homeWindows: [off('10:00', '14:00')] }), POWER_POINTS, NOW);
    expect(plan.actions.some((a) => a.kind === 'move')).toBe(false);
    expect(plan.nearbyPoints).toEqual([]);
  });
});

describe('helpers', () => {
  it('computes due times', () => {
    expect(due(570)).toEqual({ dueAt: '09:30', dueDay: 'same' });
    expect(due(300)).toEqual({ dueAt: '21:00', dueDay: 'previous' });
  });

  it('measures distance and walking time', () => {
    const km = distanceKm({ lat: 49.8357, lng: 24.0144 }, { lat: 49.8418, lng: 24.0316 });
    expect(km).toBeGreaterThan(1.2);
    expect(km).toBeLessThan(1.6);
    expect(walkMinutes(0)).toBe(1);
    expect(walkMinutes(1.2)).toBe(20);
  });

  it('checks opening hours', () => {
    const library = POWER_POINTS.find((p) => p.id === 'pt-library')!;
    expect(isOpenDuring(library, '10:05', '11:25')).toBe(true);
    expect(isOpenDuring(library, '18:00', '19:20')).toBe(false);
    expect(pickPoint([library], { lat: 49.8357, lng: 24.0144 }, '18:00', '19:20')).toBeNull();
  });
});

describe('PlannerService and controller', () => {
  const service = new PlannerService();
  const controller = new PlannerController(service);

  it('validates the plan input', () => {
    expect(() => service.plan(input({ date: '07.12.2026' }))).toThrow(PlannerInputError);
    expect(() => service.plan(input({ homeQueue: '9.9' as never }))).toThrow('Некоректна черга');
    expect(() => service.plan(input({ classes: [lesson('a', '11:00', '10:00')] }))).toThrow('Некоректний інтервал');
    expect(() => service.plan(input({ homeWindows: 'x' as never }))).toThrow(PlannerInputError);
    expect(() => service.plan(null as never)).toThrow('Порожній запит');
  });

  it('returns nearby points sorted by distance', () => {
    const points = service.nearby(49.8357, 24.0144, 2);
    expect(points).toHaveLength(2);
    expect(points[0].distanceKm).toBeLessThanOrEqual(points[1].distanceKm);
    expect(() => service.nearby(200, 0)).toThrow('Некоректні координати');
  });

  it('serves plans and maps errors to RPC 400', () => {
    expect(controller.health().status).toBe('ok');
    expect(controller.plan(input()).conflicts).toEqual([]);
    expect(controller.points({ lat: 49.84, lng: 24.03 })).toHaveLength(5);
    try {
      controller.plan(input({ date: 'bad' }));
      throw new Error('expected an error');
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toMatchObject({ status: 400 });
    }
  });
});
