"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import type { Observation, SessionView } from "@lightsync/contracts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { formatSeconds } from "@/lib/format";
import { cn } from "@/lib/utils";
import { participantLink, SuccessMark } from "./dashboard";
import { EVENT_LABEL } from "./labels";

type Flag = "identifiedClass" | "identifiedTime" | "namedAction" | "neededHelp";

const FLAGS: Array<{ key: Flag; label: string }> = [
  { key: "identifiedClass", label: "Назвав(ла) пару під загрозою" },
  { key: "identifiedTime", label: "Назвав(ла) час відключення" },
  { key: "namedAction", label: "Назвав(ла) дію до початку пари" },
  { key: "neededHelp", label: "Потрібна була підказка" },
];

export function TriState({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  const options: Array<{ v: boolean | null; text: string }> = [
    { v: true, text: "Так" },
    { v: false, text: "Ні" },
    { v: null, text: "-" },
  ];
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex shrink-0 overflow-hidden rounded-lg border">
        {options.map((o) => (
          <button
            key={o.text}
            type="button"
            role="radio"
            aria-checked={value === o.v}
            onClick={() => onChange(o.v)}
            className={cn("px-3 py-1.5 text-sm", value === o.v ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function offset(session: SessionView, at: string): string {
  const start = session.events.find((e) => e.type === "session_started")?.at ?? session.createdAt;
  return formatSeconds(Math.max(0, Math.round((Date.parse(at) - Date.parse(start)) / 1000)));
}

export function SessionDetail({ id }: { id: string }) {
  const [session, setSession] = useState<SessionView | null>(null);
  const [draft, setDraft] = useState<Observation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [scenarioDate, setScenarioDate] = useState<string | undefined>(undefined);

  useEffect(() => {
    api
      .today()
      .then((r) => setScenarioDate(r.date))
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    try {
      const s = await api.research.get(id);
      setSession(s);
      setDraft((d) => d ?? s.observation);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  if (error && !session) return <p className="text-sm text-destructive">{error}</p>;
  if (!session || !draft) return <Skeleton className="h-64 w-full" />;

  const save = async () => {
    setSaving(true);
    try {
      const updated = await api.research.observe(id, draft);
      setSession(updated);
      toast.success("Спостереження збережено");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const finish = async () => {
    try {
      setSession(await api.research.finish(id));
      toast.success("Сесію завершено");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const link = participantLink(typeof window === "undefined" ? "" : window.location.origin, id, scenarioDate);
  const m = session.metrics;

  return (
    <div className="space-y-5">
      <Link href="/research" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden /> Усі сесії
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{session.participant}</h1>
          <p className="text-sm text-muted-foreground">
            {session.device === "mobile" ? "телефон" : session.device === "desktop" ? "ноутбук" : "пристрій невідомий"} ·{" "}
            {session.status === "finished" ? "завершено" : "триває"} · успіх: <SuccessMark value={session.success} />
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            toast.success("Посилання скопійовано");
          }}
        >
          <CopyIcon aria-hidden /> Посилання для учасника
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Налаштування", formatSeconds(m.timeToSetupSec)],
          ["До сигналу", formatSeconds(m.timeToSignalSec)],
          ["До плану", formatSeconds(m.timeToPlanSec)],
          ["Усього", formatSeconds(m.totalSec)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-card p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-lg font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Спостереження</CardTitle>
          <CardDescription>Заповніть після уточнювальних питань. Успіх = пара + дія без підказки.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {FLAGS.map((f) => (
            <TriState key={f.key} label={f.label} value={draft[f.key]} onChange={(v) => setDraft({ ...draft, [f.key]: v })} />
          ))}
          <div className="space-y-1.5 pt-2">
            <Label htmlFor="quote">Відповідь своїми словами</Label>
            <Textarea id="quote" value={draft.quote} onChange={(e) => setDraft({ ...draft, quote: e.target.value })} placeholder="«Лаба о 10:05, заряджу ноут до 9:30»" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="usability">Труднощі в інтерфейсі</Label>
            <Textarea id="usability" value={draft.usability} onChange={(e) => setDraft({ ...draft, usability: e.target.value })} placeholder="Що шукав(ла), де зупинився(лась)" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Нотатки і відгук</Label>
            <Textarea id="notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button onClick={save} disabled={saving}>
              Зберегти
            </Button>
            <Button variant="outline" onClick={finish} disabled={session.status === "finished"}>
              Завершити сесію
            </Button>
          </div>
          <div className="flex items-center justify-between gap-3 border-t pt-3">
            <Label htmlFor="exclude">Виключити з аналізу (пілотний прогін)</Label>
            <Switch
              id="exclude"
              checked={session.excluded}
              onCheckedChange={async (value) => {
                try {
                  setSession(await api.research.exclude(id, value));
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Хронологія</CardTitle>
          <CardDescription>{session.events.length} подій від пристрою учасника</CardDescription>
        </CardHeader>
        <CardContent>
          {session.events.length === 0 ? (
            <p className="text-sm text-muted-foreground">Учасник ще не відкрив посилання.</p>
          ) : (
            <ol className="space-y-1.5 text-sm">
              {session.events.map((e, i) => (
                <li key={`${e.at}-${i}`} className="flex gap-3">
                  <span className="w-16 shrink-0 font-mono text-muted-foreground">{offset(session, e.at)}</span>
                  <span>
                    {EVENT_LABEL[e.type] ?? e.type}
                    {e.meta ? <span className="text-muted-foreground"> · {Object.entries(e.meta).map(([k, v]) => `${k}: ${String(v)}`).join(", ")}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
