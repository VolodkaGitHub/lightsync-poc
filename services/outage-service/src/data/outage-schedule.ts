import { dayNumber, fromMinutes, QUEUE_IDS } from '@lightsync/contracts';
import type { ISODate, OutageWindow, QueueId } from '@lightsync/contracts';

export const WINDOW_HOURS = 4;

/**
 * Hour (0-11) when the first outage of a queue starts on a date.
 * Sample model of hourly schedules: every queue is off twice a day for 4 hours, 12 hours apart,
 * and the start shifts from day to day.
 */
export function firstOutageHour(queue: QueueId, date: ISODate): number {
  const k = QUEUE_IDS.indexOf(queue);
  if (k < 0) throw new Error(`Невідома черга: ${queue}`);
  return (k * 5 + dayNumber(date) * 7) % 12;
}

export function outageWindows(queue: QueueId, date: ISODate): OutageWindow[] {
  const first = firstOutageHour(queue, date);
  const ranges: Array<[number, number]> = [];
  for (const startHour of [first, first + 12]) {
    const endHour = startHour + WINDOW_HOURS;
    if (endHour <= 24) {
      ranges.push([startHour, endHour]);
    } else {
      // The late window crosses midnight: keep the part that belongs to this date.
      ranges.push([startHour, 24]);
      ranges.push([0, endHour - 24]);
    }
  }
  return ranges
    .sort((a, b) => a[0] - b[0])
    .map(([s, e]) => ({
      queue,
      date,
      start: fromMinutes(s * 60),
      end: fromMinutes(e * 60),
      kind: 'scheduled' as const,
    }));
}
