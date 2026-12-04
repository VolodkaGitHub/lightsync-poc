"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RefreshCwIcon, SirenIcon } from "lucide-react";
import type { Conflict, PlanResponse, WeekDaySummary } from "@lightsync/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { capitalize, formatDayLong, plural } from "@/lib/format";
import type { Profile } from "@/lib/profile";
import { demoDate, track } from "@/lib/research";
import { ActionChecklist } from "./action-checklist";
import { ClassList } from "./class-list";
import { DayBar } from "./day-bar";
import { PointsPreview } from "./points-preview";
import { SignalCard } from "./signal-card";
import { WeekStrip } from "./week-strip";

function Section({ id, title, aside, children }: { id?: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3" aria-labelledby={id ? `${id}-title` : undefined}>
      <div className="flex items-end justify-between gap-2">
        <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function DayScreenSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Завантаження плану">
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export function DayScreen({ profile }: { profile: Profile }) {
  // A fixed day from ?date= or from the test-session link; otherwise the gateway picks the next study day.
  const [date, setDate] = useState<string | undefined>(() => demoDate() ?? undefined);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [week, setWeek] = useState<WeekDaySummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const tracked = useRef(new Set<string>());

  const request = {
    homeAddressId: profile.homeAddressId,
    groupId: profile.groupId,
    formatOverrides: profile.formatOverrides,
  };
  const requestKey = JSON.stringify(request);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api
      .plan({ ...JSON.parse(requestKey), date, simulateAlert: profile.simulateAlert })
      .then((result) => {
        if (!cancelled) setPlan(result);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, date, profile.simulateAlert, reload]);

  const weekFrom = plan?.date;
  useEffect(() => {
    if (!weekFrom) return;
    if (week?.some((d) => d.date === weekFrom)) return;
    let cancelled = false;
    api
      .week({ ...JSON.parse(requestKey), from: weekFrom })
      .then((result) => {
        if (!cancelled) setWeek(result);
      })
      .catch(() => {
        /* the week strip is optional */
      });
    return () => {
      cancelled = true;
    };
  }, [weekFrom, requestKey, week]);

  useEffect(() => {
    if (plan && !tracked.current.has(plan.date)) {
      tracked.current.add(plan.date);
      track("signal_viewed", { date: plan.date, conflicts: plan.conflicts.length });
    }
  }, [plan]);

  const openPlan = useCallback((conflict: Conflict) => {
    track("conflict_opened", { conflict: conflict.id, severity: conflict.severity });
    track("plan_viewed", { from: "conflict" });
    document.getElementById("plan")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const selectDay = (next: string) => {
    if (next === (date ?? plan?.date)) return;
    track("day_changed", { date: next });
    setPlan(null);
    setDate(next);
  };

  if (error && !plan) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Не вдалося завантажити план</AlertTitle>
        <AlertDescription>
          <p>{error}</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => setReload((n) => n + 1)}>
            <RefreshCwIcon aria-hidden /> Спробувати ще раз
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!plan) return <DayScreenSkeleton />;

  const atRisk = new Set(plan.conflicts.map((c) => c.classId)).size;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{capitalize(formatDayLong(plan.date))}</h1>
        <p className="text-sm text-muted-foreground">
          {plan.context.home.label} · черга {plan.homeQueue} · група {plan.context.group.name}
        </p>
      </header>

      <SignalCard signal={plan.signal} />

      {week ? <WeekStrip days={week} selected={plan.date} onSelect={selectDay} /> : null}

      {plan.alerts.length > 0 ? (
        <Alert>
          <SirenIcon aria-hidden />
          <AlertTitle>Демо: симульована повітряна тривога</AlertTitle>
          <AlertDescription>
            {plan.alerts.map((a) => `${a.start}-${a.end}, ${a.region}`).join("; ")}
          </AlertDescription>
        </Alert>
      ) : null}

      <Section title="Огляд дня">
        <DayBar
          classes={plan.classes}
          home={plan.outages.home}
          campus={plan.outages.campus}
          conflicts={plan.conflicts}
          homeQueue={plan.homeQueue}
          campusQueue={plan.campusQueue}
        />
      </Section>

      <Section
        title="Пари"
        aside={
          atRisk > 0 ? (
            <Badge variant="destructive">
              {atRisk} {plural(atRisk, "пара", "пари", "пар")} під загрозою
            </Badge>
          ) : (
            <Badge variant="outline" className="text-success">
              усе гаразд
            </Badge>
          )
        }
      >
        <ClassList classes={plan.classes} conflicts={plan.conflicts} onOpenPlan={openPlan} />
      </Section>

      {plan.actions.length > 0 ? (
        <Section id="plan" title="План дій" aside={<span className="text-xs text-muted-foreground">відмічайте виконане</span>}>
          <ActionChecklist date={plan.date} actions={plan.actions} />
        </Section>
      ) : null}

      <Section title="Де працювати без світла">
        <PointsPreview points={plan.nearbyPoints} />
      </Section>

      <p className="text-center text-xs text-muted-foreground">
        Графік відключень, розклад і точки на мапі в цій версії демонстраційні.{" "}
        <Link href="/about" className="underline underline-offset-4">
          Що це означає
        </Link>
      </p>
    </div>
  );
}
