import {
  addDays,
  dayNumber,
  formatRange,
  fromMinutes,
  isHHMM,
  isISODate,
  kyivNow,
  mondayOf,
  nextStudyDay,
  overlap,
  toInterval,
  toMinutes,
  weekdayNameUk,
  weekdayOf,
} from './time';
import { isQueueId, QUEUE_IDS } from './domain';

describe('time helpers', () => {
  it('converts HH:MM to minutes and back', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('10:05')).toBe(605);
    expect(toMinutes('24:00')).toBe(1440);
    expect(fromMinutes(605)).toBe('10:05');
    expect(fromMinutes(1440)).toBe('24:00');
    expect(fromMinutes(-30)).toBe('23:30');
  });

  it('validates time strings', () => {
    expect(isHHMM('09:30')).toBe(true);
    expect(isHHMM('24:00')).toBe(true);
    expect(isHHMM('24:01')).toBe(false);
    expect(isHHMM('9:61')).toBe(false);
    expect(isHHMM(930)).toBe(false);
    expect(() => toMinutes('later')).toThrow('Некоректний час');
    expect(() => fromMinutes(Number.NaN)).toThrow();
  });

  it('finds overlaps of half-open intervals', () => {
    const lesson = toInterval({ start: '10:05', end: '11:25' });
    expect(overlap(lesson, toInterval({ start: '10:00', end: '14:00' }))).toEqual({ start: 605, end: 685 });
    expect(overlap(lesson, toInterval({ start: '10:30', end: '12:00' }))).toEqual({ start: 630, end: 685 });
    expect(overlap(lesson, toInterval({ start: '11:25', end: '12:00' }))).toBeNull();
    expect(overlap(lesson, toInterval({ start: '08:00', end: '10:05' }))).toBeNull();
    expect(formatRange('10:00', '14:00')).toBe('10:00-14:00');
  });

  it('works with calendar dates', () => {
    expect(isISODate('2026-12-07')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('07.12.2026')).toBe(false);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(weekdayOf('2026-12-07')).toBe(1);
    expect(weekdayOf('2026-12-06')).toBe(7);
    expect(weekdayNameUk('2026-12-09')).toBe('середа');
    expect(mondayOf('2026-12-10')).toBe('2026-12-07');
    expect(dayNumber('1970-01-02')).toBe(1);
  });

  it('skips weekends when looking for the next study day', () => {
    expect(nextStudyDay('2026-12-04')).toBe('2026-12-07');
    expect(nextStudyDay('2026-12-05')).toBe('2026-12-07');
    expect(nextStudyDay('2026-12-07')).toBe('2026-12-08');
  });

  it('reads the current Kyiv date and time regardless of server time zone', () => {
    // 2026-12-04 22:30 UTC is already 00:30 on the next day in Kyiv (UTC+2 in winter).
    expect(kyivNow(new Date('2026-12-04T22:30:00Z'))).toEqual({ date: '2026-12-05', time: '00:30' });
  });
});

describe('queue ids', () => {
  it('lists 12 queues and validates them', () => {
    expect(QUEUE_IDS).toHaveLength(12);
    expect(isQueueId('3.1')).toBe(true);
    expect(isQueueId('7.1')).toBe(false);
  });
});
