import { CLASS_KIND_UK, POWER_POINT_TYPE_UK } from "@lightsync/contracts";
import type { ClassKind, ISODate, PlanAction, PowerPointType, Severity } from "@lightsync/contracts";

function utcDate(date: ISODate): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** "понеділок, 7 грудня" */
export function formatDayLong(date: ISODate): string {
  return new Intl.DateTimeFormat("uk-UA", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(utcDate(date));
}

/** "Пн" */
export function formatWeekdayShort(date: ISODate): string {
  const text = new Intl.DateTimeFormat("uk-UA", { weekday: "short", timeZone: "UTC" }).format(utcDate(date));
  return text.charAt(0).toUpperCase() + text.slice(1).replace(".", "");
}

/** "7 груд." */
export function formatDayShort(date: ISODate): string {
  return new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short", timeZone: "UTC" }).format(utcDate(date));
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Критично",
  high: "Високий ризик",
  medium: "Помірний ризик",
};

export function classKindLabel(kind: ClassKind): string {
  return CLASS_KIND_UK[kind];
}

export function pointTypeLabel(type: PowerPointType): string {
  return POWER_POINT_TYPE_UK[type];
}

export function dueLabel(action: Pick<PlanAction, "dueAt" | "dueDay">): string {
  return action.dueDay === "previous" ? `звечора, до ${action.dueAt}` : `до ${action.dueAt}`;
}

export function formatSeconds(total: number | null | undefined): string {
  if (total === null || total === undefined) return "-";
  if (total < 60) return `${total} с`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s === 0 ? `${m} хв` : `${m} хв ${s} с`;
}

/** Ukrainian plural: 1 пара, 2 пари, 5 пар. */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
