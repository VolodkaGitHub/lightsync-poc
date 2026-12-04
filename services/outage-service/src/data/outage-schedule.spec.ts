import { QUEUE_IDS, toMinutes } from '@lightsync/contracts';
import { firstOutageHour, outageWindows } from './outage-schedule';

const minutesOff = (queue: (typeof QUEUE_IDS)[number], date: string) =>
  outageWindows(queue, date).reduce((sum, w) => sum + toMinutes(w.end) - toMinutes(w.start), 0);

describe('sample outage schedule', () => {
  it('gives every queue 8 hours without power inside the date', () => {
    for (const queue of QUEUE_IDS) {
      expect(minutesOff(queue, '2026-12-07')).toBe(8 * 60);
      for (const w of outageWindows(queue, '2026-12-07')) {
        expect(toMinutes(w.start)).toBeGreaterThanOrEqual(0);
        expect(toMinutes(w.end)).toBeLessThanOrEqual(24 * 60);
        expect(toMinutes(w.end)).toBeGreaterThan(toMinutes(w.start));
      }
    }
  });

  it('is deterministic and shifts between days', () => {
    expect(outageWindows('3.1', '2026-12-08')).toEqual(outageWindows('3.1', '2026-12-08'));
    expect(firstOutageHour('3.1', '2026-12-08')).not.toBe(firstOutageHour('3.1', '2026-12-09'));
  });

  it('splits a late window that crosses midnight', () => {
    // Queue 1.1 on Monday 2026-12-07 is the test scenario: 10:00-14:00 and a late window.
    expect(outageWindows('1.1', '2026-12-07').map((w) => `${w.start}-${w.end}`)).toEqual([
      '00:00-02:00',
      '10:00-14:00',
      '22:00-24:00',
    ]);
  });

  it('rejects unknown queues', () => {
    expect(() => firstOutageHour('9.9' as never, '2026-12-07')).toThrow('Невідома черга');
  });
});
