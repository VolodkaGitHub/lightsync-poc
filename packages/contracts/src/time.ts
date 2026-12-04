/** Time of day in 24h format, e.g. "09:30". "24:00" is allowed as the end of a day. */
export type HHMM = string;
/** Calendar date in ISO format, e.g. "2026-12-07". */
export type ISODate = string;

export interface MinuteInterval {
  start: number;
  end: number;
}

const TIME_RE = /^(\d{1,2}):(\d{2})$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export const KYIV_TZ = 'Europe/Kyiv';

export function isHHMM(value: unknown): value is HHMM {
  if (typeof value !== 'string') return false;
  const m = TIME_RE.exec(value);
  if (!m) return false;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return (h < 24 && min < 60) || (h === 24 && min === 0);
}

export function toMinutes(time: HHMM): number {
  if (!isHHMM(time)) throw new Error(`Некоректний час: ${String(time)}`);
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number): HHMM {
  if (!Number.isFinite(total)) throw new Error(`Некоректна кількість хвилин: ${total}`);
  if (total === 24 * 60) return '24:00';
  const normalized = ((Math.round(total) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toInterval(range: { start: HHMM; end: HHMM }): MinuteInterval {
  return { start: toMinutes(range.start), end: toMinutes(range.end) };
}

/** Intersection of two half-open intervals [start, end). Touching intervals do not overlap. */
export function overlap(a: MinuteInterval, b: MinuteInterval): MinuteInterval | null {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return end > start ? { start, end } : null;
}

export function formatRange(start: HHMM, end: HHMM): string {
  return `${start}-${end}`;
}

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string') return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

function parseDate(date: ISODate): Date {
  if (!isISODate(date)) throw new Error(`Некоректна дата: ${String(date)}`);
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDate(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function addDays(date: ISODate, days: number): ISODate {
  return formatDate(new Date(parseDate(date).getTime() + days * DAY_MS));
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function weekdayOf(date: ISODate): number {
  const day = parseDate(date).getUTCDay();
  return day === 0 ? 7 : day;
}

export function isStudyDay(date: ISODate): boolean {
  return weekdayOf(date) <= 5;
}

/** Days since 1970-01-01; used to make sample data deterministic for a date. */
export function dayNumber(date: ISODate): number {
  return Math.floor(parseDate(date).getTime() / DAY_MS);
}

/** First Monday-Friday date strictly after `date`. */
export function nextStudyDay(date: ISODate): ISODate {
  let next = addDays(date, 1);
  while (!isStudyDay(next)) next = addDays(next, 1);
  return next;
}

export function mondayOf(date: ISODate): ISODate {
  return addDays(date, 1 - weekdayOf(date));
}

/** Current date and time in Kyiv, independent of the server time zone. */
export function kyivNow(now: Date = new Date()): { date: ISODate; time: HHMM } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: KYIV_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

export const WEEKDAYS_UK = ['понеділок', 'вівторок', 'середа', 'четвер', "п'ятниця", 'субота', 'неділя'] as const;
export const WEEKDAYS_SHORT_UK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'] as const;

export function weekdayNameUk(date: ISODate): string {
  return WEEKDAYS_UK[weekdayOf(date) - 1];
}

export function minutesBetween(a: HHMM, b: HHMM): number {
  return toMinutes(b) - toMinutes(a);
}
