"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { NavigationIcon, PlugZapIcon } from "lucide-react";
import type { NearbyPoint } from "@lightsync/contracts";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { pointTypeLabel } from "@/lib/format";
import { useProfile } from "@/lib/profile";
import { track } from "@/lib/research";
import { cn } from "@/lib/utils";

const PointsMap = dynamic(() => import("@/components/points/points-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-[45vh] min-h-64 w-full rounded-xl" />,
});

/** Lviv Polytechnic main building: used when the profile has no coordinates. */
const FALLBACK = { lat: 49.8357, lng: 24.0144 };

export default function PointsPage() {
  const profile = useProfile();
  const [points, setPoints] = useState<NearbyPoint[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  const home = profile && profile.homeLat !== null && profile.homeLng !== null ? { lat: profile.homeLat, lng: profile.homeLng } : FALLBACK;

  useEffect(() => {
    setFocus(new URLSearchParams(window.location.search).get("focus"));
  }, []);

  useEffect(() => {
    if (profile === undefined) return;
    api
      .points(home.lat, home.lng, 12)
      .then(setPoints)
      .catch((e: Error) => setError(e.message));
  }, [profile, home.lat, home.lng]);

  const select = useCallback((id: string) => {
    setFocus(id);
    track("point_opened", { point: id, from: "map" });
  }, []);

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Точки з живленням</h1>
          <p className="text-sm text-muted-foreground">
            Коворкінги, кав&apos;ярні з генератором і пункти незламності поруч{profile ? ` із ${profile.homeLabel}` : ""}. Дані демонстраційні.
          </p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {points ? <PointsMap home={home} points={points} focusId={focus} onSelect={select} /> : <Skeleton className="h-[45vh] min-h-64 w-full rounded-xl" />}

        <ul className="space-y-2">
          {points?.map((p) => (
            <li key={p.id}>
              <div
                className={cn("flex items-start gap-3 rounded-xl border bg-card p-3", focus === p.id && "border-primary ring-1 ring-primary")}
                data-testid="point-item"
              >
                <button type="button" onClick={() => select(p.id)} className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/25" aria-label={`Показати ${p.name} на мапі`}>
                  <PlugZapIcon className="size-4.5" aria-hidden />
                </button>
                {/* Distance shares only the name row; details, amenities and the route use the full width. */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" className="min-w-0 text-left font-medium leading-snug hover:underline" onClick={() => select(p.id)}>
                      {p.name}
                    </button>
                    <span className="shrink-0 text-sm font-medium tabular-nums">{p.distanceKm} км</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {pointTypeLabel(p.type)} · {p.address} ·{" "}
                    <span className="whitespace-nowrap">
                      {p.opens}-{p.closes}
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {p.amenities.map((a) => (
                      <Badge key={a} variant="secondary">
                        {a}
                      </Badge>
                    ))}
                    <a
                      className="ml-auto inline-flex items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
                      href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${home.lat}%2C${home.lng}%3B${p.lat}%2C${p.lng}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <NavigationIcon className="size-3" aria-hidden /> ~{p.walkMinutes} хв пішки
                    </a>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
