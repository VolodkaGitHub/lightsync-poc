"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CopyIcon, ExternalLinkIcon, FileDownIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import type { ResearchSummary, SessionView } from "@lightsync/contracts";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatSeconds } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TASK_SCRIPT } from "./labels";

export function participantLink(origin: string, id: string, date?: string): string {
  return `${origin}/?session=${id}${date ? `&date=${date}` : ""}`;
}

export function SuccessMark({ value }: { value: boolean | null }) {
  if (value === null) return <span className="text-muted-foreground">-</span>;
  return value ? <span className="font-semibold text-success">так</span> : <span className="font-semibold text-destructive">ні</span>;
}

export function CriterionCard({ summary }: { summary: ResearchSummary | null }) {
  const status =
    !summary || summary.met === null
      ? { text: "Потрібно щонайменше 3 оцінені сесії", tone: "secondary" as const }
      : summary.met
        ? { text: "Критерій виконано", tone: "default" as const }
        : { text: "Критерій не виконано", tone: "destructive" as const };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Критерій успіху</CardTitle>
        <CardDescription>
          Учасник без підказок називає пару під загрозою і дію до її початку. Потрібно щонайменше{" "}
          {Math.round((summary?.requiredShare ?? 0.75) * 100)}% учасників: 4 з 5 або 3 з 4.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-3xl font-semibold tabular-nums" data-testid="criterion-score">
          {summary ? `${summary.successes} з ${summary.evaluated}` : "-"}
          {summary && summary.evaluated > 0 ? (
            <span className="ml-2 text-base font-normal text-muted-foreground">потрібно {summary.required}</span>
          ) : null}
        </p>
        <Badge variant={status.tone}>{status.text}</Badge>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Медіана до сигналу</dt>
            <dd className="font-medium">{formatSeconds(summary?.medianTimeToSignalSec)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Медіана до плану</dt>
            <dd className="font-medium">{formatSeconds(summary?.medianTimeToPlanSec)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

function NewSession({ count, onCreated }: { count: number; onCreated: (s: SessionView) => void }) {
  const [participant, setParticipant] = useState("");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [busy, setBusy] = useState(false);
  const label = participant.trim() || `Учасник ${count + 1}`;

  const create = async () => {
    setBusy(true);
    try {
      const session = await api.research.create({ participant: label, device, scenario: "signal" });
      setParticipant("");
      onCreated(session);
      toast.success(`Сесію «${session.participant}» створено`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Нова сесія</CardTitle>
        <CardDescription>Лише мітка учасника, без імені та прізвища.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="participant">Мітка</Label>
          <Input id="participant" value={participant} placeholder={`Учасник ${count + 1}`} maxLength={40} onChange={(e) => setParticipant(e.target.value)} />
        </div>
        <div className="flex gap-2" role="radiogroup" aria-label="Пристрій">
          {(["mobile", "desktop"] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={device === d}
              onClick={() => setDevice(d)}
              className={cn("flex-1 rounded-lg border px-3 py-2 text-sm", device === d ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {d === "mobile" ? "Телефон" : "Ноутбук"}
            </button>
          ))}
        </div>
        <Button className="w-full" onClick={create} disabled={busy}>
          <PlusIcon aria-hidden /> Створити сесію
        </Button>
      </CardContent>
    </Card>
  );
}

export function ResearchDashboard() {
  const [sessions, setSessions] = useState<SessionView[] | null>(null);
  const [summary, setSummary] = useState<ResearchSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [scenarioDate, setScenarioDate] = useState("");

  useEffect(() => {
    api
      .today()
      .then((r) => setScenarioDate((current) => current || r.date))
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    try {
      const [list, sum] = await Promise.all([api.research.list(), api.research.summary()]);
      setSessions(list);
      setSummary(sum);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Посилання скопійовано");
    } catch {
      toast.error("Не вдалося скопіювати");
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Тестування POC з користувачами</h1>
        <p className="text-sm text-muted-foreground">
          Сторінка для фасилітатора: створіть сесію, дайте учаснику посилання, спостерігайте без підказок і заповніть журнал.
        </p>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <CriterionCard summary={summary} />
        <NewSession count={sessions?.length ?? 0} onCreated={(s) => setSessions((prev) => [s, ...(prev ?? [])])} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Завдання для учасника</CardTitle>
          <CardDescription>Прочитайте вголос. Не підказуйте, куди натискати.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">{TASK_SCRIPT.intro}</p>
          <blockquote className="border-l-4 border-brand pl-3 text-base">{TASK_SCRIPT.scenario}</blockquote>
          <p className="font-medium">Після завдання запитайте:</p>
          <ol className="list-decimal space-y-1 pl-5">
            {TASK_SCRIPT.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Label htmlFor="scenario-date">День сценарію в посиланнях</Label>
            <Input id="scenario-date" type="date" className="w-44" value={scenarioDate} onChange={(e) => setScenarioDate(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle>Журнал сесій</CardTitle>
            <CardDescription>Оновлюється автоматично кожні 5 секунд.</CardDescription>
          </div>
          <a href="/api/research/export.csv" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <FileDownIcon aria-hidden /> CSV
          </a>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Учасник</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>До сигналу</TableHead>
                <TableHead>Успіх</TableHead>
                <TableHead>Посилання</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Сесій ще немає.
                  </TableCell>
                </TableRow>
              ) : null}
              {sessions?.map((s) => (
                <TableRow key={s.id} className={cn(s.excluded && "opacity-50")}>
                  <TableCell className="font-medium">
                    <Link href={`/research/${s.id}`} className="underline underline-offset-4">
                      {s.participant}
                    </Link>
                    {s.excluded ? <span className="ml-1 text-xs text-muted-foreground">(виключено)</span> : null}
                  </TableCell>
                  <TableCell>{s.status === "finished" ? "завершено" : `${s.events.length} подій`}</TableCell>
                  <TableCell className="tabular-nums">{formatSeconds(s.metrics.timeToSignalSec)}</TableCell>
                  <TableCell>
                    <SuccessMark value={s.success} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="icon-sm" variant="ghost" aria-label="Скопіювати посилання для учасника" onClick={() => copy(participantLink(origin, s.id, scenarioDate))}>
                        <CopyIcon aria-hidden />
                      </Button>
                      <a
                        href={participantLink(origin, s.id, scenarioDate)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Відкрити як учасник"
                        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      >
                        <ExternalLinkIcon aria-hidden />
                      </a>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
