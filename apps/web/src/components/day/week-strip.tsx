"use client";

import type { WeekDaySummary } from "@lightsync/contracts";
import { formatDayShort, formatWeekdayShort, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

export function WeekStrip({
  days,
  selected,
  onSelect,
}: {
  days: WeekDaySummary[];
  selected: string;
  onSelect: (date: string) => void;
}) {
  return (
    <div role="tablist" aria-label="Дні тижня" className="grid grid-cols-5 gap-1.5">
      {days.map((day) => {
        const active = day.date === selected;
        const label = `${formatWeekdayShort(day.date)}, ${formatDayShort(day.date)}: ${
          day.conflicts > 0 ? `${day.conflicts} ${plural(day.conflicts, "пара", "пари", "пар")} під загрозою` : "без ризиків"
        }`;
        return (
          <button
            key={day.date}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={label}
            onClick={() => onSelect(day.date)}
            className={cn(
              "relative flex flex-col items-center rounded-xl border px-1 py-2 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            <span className="font-medium">{formatWeekdayShort(day.date)}</span>
            <span className={cn("text-xs", active ? "opacity-80" : "text-muted-foreground")}>{formatDayShort(day.date)}</span>
            <span
              aria-hidden
              className={cn(
                "mt-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-semibold",
                day.conflicts > 0 ? "bg-destructive text-white" : day.classes > 0 ? "bg-success/20 text-success" : "bg-muted text-muted-foreground",
              )}
            >
              {day.conflicts > 0 ? day.conflicts : day.classes > 0 ? "✓" : "-"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
