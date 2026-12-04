"use client";

import { Building2Icon, HouseIcon, SirenIcon, TriangleAlertIcon, ZapIcon } from "lucide-react";
import type { ClassSession, Conflict } from "@lightsync/contracts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { classKindLabel, SEVERITY_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

function ConflictNote({ conflict }: { conflict: Conflict }) {
  const Icon = conflict.cause === "alert" ? SirenIcon : ZapIcon;
  return (
    <p className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      <span>{conflict.headline}</span>
    </p>
  );
}

export function ClassList({
  classes,
  conflicts,
  onOpenPlan,
}: {
  classes: ClassSession[];
  conflicts: Conflict[];
  onOpenPlan: (conflict: Conflict) => void;
}) {
  if (classes.length === 0) {
    return <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Цього дня пар немає.</p>;
  }

  return (
    <ol className="space-y-2.5" aria-label="Пари дня">
      {classes.map((c) => {
        const own = conflicts.filter((x) => x.classId === c.id);
        const worst = own.find((x) => x.severity === "critical") ?? own.find((x) => x.severity === "high") ?? own[0];
        const online = c.format === "online";
        return (
          <li
            key={c.id}
            className={cn(
              "rounded-xl border bg-card p-3.5 shadow-xs",
              worst && "border-destructive/50 ring-1 ring-destructive/20",
            )}
            data-testid="class-item"
            data-at-risk={worst ? "true" : "false"}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-sm text-muted-foreground">
                  {c.start}-{c.end} · {c.pair} пара
                </p>
                <p className="mt-0.5 font-medium leading-snug">{c.title}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>{classKindLabel(c.kind)}</span>
                  <span className="flex items-center gap-1">
                    {online ? <HouseIcon className="size-3.5" aria-hidden /> : <Building2Icon className="size-3.5" aria-hidden />}
                    {online ? "онлайн, з дому" : `у корпусі${c.room ? `, ауд. ${c.room}` : ""}`}
                  </span>
                </p>
              </div>
              {worst ? (
                <Badge variant="destructive" className="shrink-0">
                  <TriangleAlertIcon aria-hidden />
                  {SEVERITY_LABEL[worst.severity]}
                </Badge>
              ) : (
                <Badge variant="outline" className="shrink-0 text-success">
                  без ризику
                </Badge>
              )}
            </div>
            {worst ? (
              <div className="mt-3 space-y-2 border-t pt-3">
                {own.map((x) => (
                  <ConflictNote key={x.id} conflict={x} />
                ))}
                <Button size="sm" className="mt-1 w-full sm:w-auto" onClick={() => onOpenPlan(worst)}>
                  Що зробити заздалегідь?
                </Button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
