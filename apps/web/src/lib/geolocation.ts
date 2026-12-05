"use client";

import { useCallback, useEffect, useState } from "react";

export type GeoStatus = "idle" | "locating" | "granted" | "denied" | "unavailable" | "error";

export interface GeoPosition {
  lat: number;
  lng: number;
  /** Accuracy radius in metres, as reported by the browser. */
  accuracy: number;
  at: number;
}

export class GeoError extends Error {
  constructor(readonly reason: Exclude<GeoStatus, "idle" | "locating" | "granted">) {
    super(reason);
    this.name = "GeoError";
  }
}

const CACHE_KEY = "lightsync.geo.last";
const CACHE_MS = 10 * 60 * 1000;

/** Last position from this tab (10 minutes), so moving between pages does not ask again. */
export function readCachedPosition(now: number = Date.now()): GeoPosition | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as GeoPosition;
    if (typeof p.lat !== "number" || typeof p.lng !== "number" || now - p.at > CACHE_MS) return null;
    return p;
  } catch {
    return null;
  }
}

function cachePosition(p: GeoPosition): void {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(p));
  } catch {
    /* optional */
  }
}

/** One position from the browser. Coordinates stay in the browser except for the distance request. */
export function locate(timeoutMs = 10_000): Promise<GeoPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new GeoError("unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          at: Date.now(),
        }),
      (err) => reject(new GeoError(err.code === 1 ? "denied" : err.code === 2 ? "unavailable" : "error")),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}

export async function geoPermission(): Promise<PermissionState | "unknown"> {
  try {
    const status = await navigator.permissions.query({ name: "geolocation" as PermissionName });
    return status.state;
  } catch {
    return "unknown";
  }
}

/**
 * "auto": asks right away (the browser shows its own permission prompt).
 * "if-granted": uses the location only when the user has already allowed it; otherwise waits for request().
 */
export function useGeolocation(mode: "auto" | "if-granted" = "auto") {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [position, setPosition] = useState<GeoPosition | null>(null);

  const request = useCallback(async () => {
    setStatus("locating");
    try {
      const p = await locate();
      cachePosition(p);
      setPosition(p);
      setStatus("granted");
    } catch (e) {
      setStatus(e instanceof GeoError ? e.reason : "error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cached = readCachedPosition();
    if (cached) {
      setPosition(cached);
      setStatus("granted");
      return;
    }
    void (async () => {
      if (mode === "if-granted" && (await geoPermission()) !== "granted") return;
      if (!cancelled) await request();
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, request]);

  return { status, position, request };
}

export const GEO_MESSAGE: Record<Exclude<GeoStatus, "granted">, string> = {
  idle: "",
  locating: "Визначаємо, де ви зараз…",
  denied: "Доступ до геолокації заборонено, тому відстані рахуємо від домашньої адреси. Дозволити можна в налаштуваннях браузера.",
  unavailable: "Браузер не зміг визначити місцезнаходження, тому відстані рахуємо від домашньої адреси.",
  error: "Не вдалося вчасно визначити місцезнаходження, тому відстані рахуємо від домашньої адреси.",
};
