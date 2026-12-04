import { toMinutes } from "@lightsync/contracts";
import type { ClassSession, Conflict, OutageWindow } from "@lightsync/contracts";
import { cn } from "@/lib/utils";

const FROM = 7 * 60;
const TO = 22 * 60;
const SPAN = TO - FROM;
const TICKS = [8, 10, 12, 14, 16, 18, 20];

function position(start: string, end: string) {
  const s = Math.max(FROM, toMinutes(start));
  const e = Math.min(TO, toMinutes(end));
  if (e <= s) return null;
  return { left: `${((s - FROM) / SPAN) * 100}%`, width: `${((e - s) / SPAN) * 100}%` };
}

function Track({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
      <span className="truncate text-xs text-muted-foreground">{label}</span>
      <div className="relative h-5 rounded-md bg-muted">{children}</div>
    </div>
  );
}

/** A 07:00-22:00 overview: outages at home and on campus against the classes of the day. */
export function DayBar({
  classes,
  home,
  campus,
  conflicts,
  homeQueue,
  campusQueue,
}: {
  classes: ClassSession[];
  home: OutageWindow[];
  campus: OutageWindow[];
  conflicts: Conflict[];
  homeQueue: string;
  campusQueue: string;
}) {
  const atRisk = new Set(conflicts.map((c) => c.classId));
  return (
    <figure className="space-y-1.5" aria-label="Огляд дня: відключення і пари">
      <Track label={`Вдома ${homeQueue}`}>
        {home.map((w) => {
          const pos = position(w.start, w.end);
          return pos ? (
            <span key={`h-${w.start}`} title={`Немає світла ${w.start}-${w.end}`} className="absolute inset-y-0 rounded-md bg-outage" style={pos} />
          ) : null;
        })}
      </Track>
      <Track label="Пари">
        {classes.map((c) => {
          const pos = position(c.start, c.end);
          return pos ? (
            <span
              key={c.id}
              title={`${c.start}-${c.end} ${c.title}`}
              className={cn(
                "absolute inset-y-0.5 rounded-sm",
                atRisk.has(c.id) ? "bg-destructive" : c.format === "online" ? "bg-brand" : "bg-success",
              )}
              style={pos}
            />
          ) : null;
        })}
      </Track>
      <Track label={`Корпус ${campusQueue}`}>
        {campus.map((w) => {
          const pos = position(w.start, w.end);
          return pos ? (
            <span key={`c-${w.start}`} title={`У корпусі немає світла ${w.start}-${w.end}`} className="absolute inset-y-0 rounded-md bg-outage/70" style={pos} />
          ) : null;
        })}
      </Track>
      <div className="grid grid-cols-[4.5rem_1fr] gap-2">
        <span />
        <div className="relative h-4 text-[10px] text-muted-foreground">
          {TICKS.map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${((h * 60 - FROM) / SPAN) * 100}%` }}>
              {String(h).padStart(2, "0")}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-outage" />немає світла</span>
        <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-brand" />онлайн-пара</span>
        <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-success" />пара в корпусі</span>
        <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-destructive" />під загрозою</span>
      </figcaption>
    </figure>
  );
}
