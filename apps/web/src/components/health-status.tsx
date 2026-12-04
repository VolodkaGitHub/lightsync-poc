"use client";

import { useEffect, useState } from "react";
import { api, type HealthResponse } from "@/lib/api";
import { cn } from "@/lib/utils";

export function HealthStatus() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="text-sm text-destructive">API недоступний: {error}</p>;
  if (!health) return <p className="text-sm text-muted-foreground">Перевіряю сервіси…</p>;

  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label="Стан мікросервісів">
      {health.services.map((s) => (
        <li key={s.service} className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm">
          <span className="font-mono">{s.service}</span>
          <span className={cn("flex items-center gap-1.5", s.status === "ok" ? "text-success" : "text-destructive")}>
            <span className={cn("size-2 rounded-full", s.status === "ok" ? "bg-success" : "bg-destructive")} aria-hidden />
            {s.status === "ok" ? `працює · ${s.latencyMs ?? 0} мс` : "недоступний"}
          </span>
        </li>
      ))}
    </ul>
  );
}
