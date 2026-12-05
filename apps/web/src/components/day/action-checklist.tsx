"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BatteryChargingIcon,
  CircleHelpIcon,
  DownloadIcon,
  MapPinIcon,
  MessageSquareTextIcon,
  SmartphoneIcon,
} from "lucide-react";
import type { ActionKind, PlanAction } from "@lightsync/contracts";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { dueLabel } from "@/lib/format";
import { readChecklist, writeChecklist } from "@/lib/profile";
import { track } from "@/lib/research";
import { cn } from "@/lib/utils";
import { NoBreakTimes } from "@/components/no-break-times";
import { TeacherMessage } from "./teacher-message";

const ICONS: Record<ActionKind, typeof BatteryChargingIcon> = {
  charge: BatteryChargingIcon,
  download: DownloadIcon,
  connectivity: SmartphoneIcon,
  move: MapPinIcon,
  notify: MessageSquareTextIcon,
  check: CircleHelpIcon,
};

export function ActionChecklist({ date, actions }: { date: string; actions: PlanAction[] }) {
  const [done, setDone] = useState<string[]>(() => readChecklist(date));
  const [shownFor, setShownFor] = useState(date);
  if (shownFor !== date) {
    // The day changed: load that day's checklist.
    setShownFor(date);
    setDone(readChecklist(date));
  }

  const toggle = (id: string, checked: boolean) => {
    const next = checked ? [...done, id] : done.filter((x) => x !== id);
    setDone(next);
    writeChecklist(date, next);
    track("action_toggled", { action: id, done: checked });
  };

  const completed = actions.filter((a) => done.includes(a.id)).length;
  const percent = actions.length === 0 ? 0 : Math.round((completed / actions.length) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Progress value={percent} className="flex-1 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-foreground/12" aria-label="Виконання плану" />
        <span className="shrink-0 text-sm tabular-nums text-muted-foreground" data-testid="plan-progress">
          {completed} з {actions.length}
        </span>
      </div>
      <ul className="space-y-2">
        {actions.map((action) => {
          const Icon = ICONS[action.kind];
          const checked = done.includes(action.id);
          const inputId = `action-${action.id}`;
          return (
            <li key={action.id} className={cn("rounded-xl border bg-card p-3", checked && "bg-muted/60")}>
              <div className="flex items-start gap-3">
                <Checkbox id={inputId} checked={checked} onCheckedChange={(value) => toggle(action.id, value)} className="mt-1" />
                <div className="min-w-0 flex-1">
                  {/* The title gets the full width; the deadline opens the detail line instead of taking a column. */}
                  <label htmlFor={inputId} className={cn("flex cursor-pointer items-start gap-2 font-medium leading-snug", checked && "text-muted-foreground line-through")}>
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span>
                      <NoBreakTimes text={action.title} />
                    </span>
                  </label>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    <Badge variant={action.dueDay === "previous" ? "secondary" : "outline"} className="mr-1.5 font-mono text-foreground">
                      {dueLabel(action)}
                    </Badge>
                    <NoBreakTimes text={action.detail} />
                  </p>
                  {action.pointId ? (
                    <Link
                      href={`/points?focus=${action.pointId}`}
                      className="mt-1.5 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
                      onClick={() => track("point_opened", { point: action.pointId ?? null, from: "plan" })}
                    >
                      Показати на мапі
                    </Link>
                  ) : null}
                  {action.template ? <TeacherMessage template={action.template} /> : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
