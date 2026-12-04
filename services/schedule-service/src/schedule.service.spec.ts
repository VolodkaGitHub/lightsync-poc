import { RpcException } from '@nestjs/microservices';
import { ScheduleController } from './schedule.controller';
import { ScheduleError, ScheduleService } from './schedule.service';
import { PAIR_TIMES, TIMETABLES } from './data/timetable';

describe('ScheduleService', () => {
  const service = new ScheduleService();

  it('lists groups with their campus', () => {
    const groups = service.groups();
    expect(groups.map((g) => g.id)).toEqual(['pzip-11', 'pz-22', 'ki-31']);
    expect(service.group('pzip-11').campusAddressId).toBe('lpnu-main');
  });

  it('builds the Monday timetable of ПЗІП-11 with real pair times', () => {
    const classes = service.day('pzip-11', '2026-12-07');
    expect(classes.map((c) => [c.pair, c.start, c.end, c.format])).toEqual([
      [1, '08:30', '09:50', 'online'],
      [2, '10:05', '11:25', 'online'],
      [4, '13:15', '14:35', 'offline'],
    ]);
    expect(classes[0].id).toBe('pzip-11-2026-12-07-p1');
    expect(classes[2].room).toBe('211 ГК');
  });

  it('has no classes on weekends', () => {
    expect(service.day('pzip-11', '2026-12-05')).toEqual([]);
    expect(service.day('pzip-11', '2026-12-06')).toEqual([]);
  });

  it('builds a Monday-Friday week from any day of it', () => {
    const week = service.week('pzip-11', '2026-12-10');
    expect(new Set(week.map((c) => c.date))).toEqual(
      new Set(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']),
    );
    expect(week).toHaveLength(Object.values(TIMETABLES['pzip-11']).flat().length);
  });

  it('uses only defined pair numbers', () => {
    for (const days of Object.values(TIMETABLES)) {
      for (const slot of Object.values(days).flat()) expect(PAIR_TIMES[slot.pair]).toBeDefined();
    }
  });

  it('rejects unknown groups and invalid dates', () => {
    expect(() => service.group('xx-00')).toThrow(ScheduleError);
    expect(() => service.day('pzip-11', 'monday')).toThrow('Некоректна дата');
    expect(() => service.week('pzip-11', '2026-02-31')).toThrow(ScheduleError);
  });
});

describe('ScheduleController', () => {
  const controller = new ScheduleController(new ScheduleService());

  it('answers health checks and lists groups', () => {
    expect(controller.health().status).toBe('ok');
    expect(controller.groups()).toHaveLength(3);
    expect(controller.group({ id: 'ki-31' }).name).toBe('КІ-31');
  });

  it('returns day and week schedules', () => {
    expect(controller.day({ groupId: 'pz-22', date: '2026-12-07' })).toHaveLength(2);
    expect(controller.week({ groupId: 'ki-31', date: '2026-12-07' }).length).toBeGreaterThan(0);
  });

  it('maps errors to RPC errors with HTTP-like status', () => {
    try {
      controller.group({ id: 'missing' });
      throw new Error('expected an error');
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toEqual({ status: 404, message: 'Групу не знайдено' });
    }
  });
});
