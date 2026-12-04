import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { HealthStatus } from "@/components/health-status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Про POC · LightSync" };

const IN_SCOPE = [
  "Адреса → черга відключень (демо-адреси Львова)",
  "Розклад групи (зразковий) і графік відключень на день",
  "Детектор конфліктів: онлайн-пари проти відключень удома, пари в корпусі проти відключень корпусу",
  "Сигнал-сповіщення за 3 години до ризику з конкретною дією",
  "План дій із дедлайнами, шаблон повідомлення викладачу",
  "Точки з живленням поруч на мапі",
  "Журнал тестових сесій і критерій успіху",
];

const OUT_OF_SCOPE = [
  "Реальні графіки обленерго та API тривог (у POC зразкові дані)",
  "Справжні push-сповіщення й Telegram-бот (показано вигляд сповіщення)",
  "Імпорт із Google Calendar чи розкладу університету",
  "Акаунти, оплата, тарифи Plus, Teams і Campus",
  "Офлайн-пакет матеріалів і факт «світло є/нема» від спільноти",
];

export default function AboutPage() {
  const repo = process.env.NEXT_PUBLIC_REPO_URL;
  return (
    <AppShell>
      <article className="space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">LightSync · Proof of Concept</h1>
          <p className="text-muted-foreground">
            Перевіряємо, чи розуміють студенти персональний сигнал «графік відключень × мій розклад» і чи можуть заздалегідь діяти за ним.
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Проблема</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed">
            Студенти зі змішаним навчанням вручну зіставляють графік відключень, розклад пар і новини про тривоги. Про конфлікт часто
            дізнаються, коли світло вже зникло посеред пари чи контрольної. Наявні сервіси показують графік, але не знають розкладу людини.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Гіпотеза і критерій успіху</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed">
            <p>
              Ми віримо, що студенти зі змішаним навчанням без підказок можуть визначити, яку пару зачепить відключення, і назвати, що
              зробити до її початку, за допомогою персонального сигналу LightSync.
            </p>
            <p>
              <span className="font-medium">Критерій:</span> щонайменше 4 з 5 учасників (≥ 75%) без підказок називають пару під загрозою і
              дію з дедлайном. Інакше переглядаємо подачу сигналу.
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Що входить у POC</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {IN_SCOPE.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Свідомо поза межами</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {OUT_OF_SCOPE.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Архітектура</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-2 font-mono text-xs sm:text-sm">
              <div className="rounded-lg border bg-brand/20 p-2 text-center">Next.js 16 + shadcn/ui · мобільна верстка</div>
              <div className="text-center text-muted-foreground">↓ REST /api</div>
              <div className="rounded-lg border bg-muted p-2 text-center">API Gateway · NestJS</div>
              <div className="text-center text-muted-foreground">↓ TCP-повідомлення</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border p-2 text-center">outage-service</div>
                <div className="rounded-lg border p-2 text-center">schedule-service</div>
                <div className="rounded-lg border p-2 text-center">planner-service</div>
                <div className="rounded-lg border p-2 text-center">research-service → PostgreSQL</div>
              </div>
            </div>
            <HealthStatus />
          </CardContent>
        </Card>

        <p className="text-sm text-muted-foreground">
          Для тестування з користувачами: <Link href="/research" className="underline underline-offset-4">сторінка фасилітатора</Link>.
          {repo ? (
            <>
              {" "}
              Код:{" "}
              <a href={repo} className="underline underline-offset-4" target="_blank" rel="noreferrer">
                GitHub
              </a>
              .
            </>
          ) : null}
        </p>
      </article>
    </AppShell>
  );
}
