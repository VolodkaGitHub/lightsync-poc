import { Injectable } from '@nestjs/common';
import { addDays, isISODate, mondayOf, weekdayOf } from '@lightsync/contracts';
import type { ClassSession, ISODate, StudyGroup } from '@lightsync/contracts';
import { GROUPS, PAIR_TIMES, TIMETABLES } from './data/timetable';

export class ScheduleError extends Error {
  constructor(
    readonly status: 400 | 404,
    message: string,
  ) {
    super(message);
  }
}

@Injectable()
export class ScheduleService {
  groups(): StudyGroup[] {
    return GROUPS;
  }

  group(id: string): StudyGroup {
    const group = GROUPS.find((g) => g.id === id);
    if (!group) throw new ScheduleError(404, 'Групу не знайдено');
    return group;
  }

  day(groupId: string, date: ISODate): ClassSession[] {
    this.group(groupId);
    if (!isISODate(date)) throw new ScheduleError(400, `Некоректна дата: ${String(date)}`);
    const slots = TIMETABLES[groupId]?.[weekdayOf(date)] ?? [];
    return slots
      .map((slot) => ({
        id: `${groupId}-${date}-p${slot.pair}`,
        groupId,
        date,
        pair: slot.pair,
        start: PAIR_TIMES[slot.pair].start,
        end: PAIR_TIMES[slot.pair].end,
        title: slot.title,
        kind: slot.kind,
        format: slot.format,
        ...(slot.room ? { room: slot.room } : {}),
      }))
      .sort((a, b) => a.pair - b.pair);
  }

  /** Monday-Friday of the week that contains `date`. */
  week(groupId: string, date: ISODate): ClassSession[] {
    if (!isISODate(date)) throw new ScheduleError(400, `Некоректна дата: ${String(date)}`);
    const monday = mondayOf(date);
    return [0, 1, 2, 3, 4].flatMap((offset) => this.day(groupId, addDays(monday, offset)));
  }
}
