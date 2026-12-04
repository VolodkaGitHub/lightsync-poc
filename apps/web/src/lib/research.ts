"use client";

import type { ResearchEvent, ResearchEventType } from "@lightsync/contracts";
import { clearProfile } from "./profile";
import { storage } from "./storage";

/**
 * Test-session tracking for the POC. Only active when the facilitator opened the app with
 * ?session=<id>. Events are anonymous (no names, no addresses) and sent in small batches.
 */
export const SESSION_KEY = "lightsync.research.session";
/** Day shown in a test scenario or a demo, e.g. "2026-12-07". */
export const DEMO_DATE_KEY = "lightsync.demo.date";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function demoDate(): string | null {
  if (typeof window !== "undefined") {
    const fromUrl = new URLSearchParams(window.location.search).get("date");
    if (fromUrl && DATE_RE.test(fromUrl)) return fromUrl;
  }
  const stored = storage.get(DEMO_DATE_KEY);
  return stored && DATE_RE.test(stored) ? stored : null;
}

export function setDemoDate(date: string | null): void {
  if (date && DATE_RE.test(date)) storage.set(DEMO_DATE_KEY, date);
  else storage.remove(DEMO_DATE_KEY);
}
const FLUSH_DELAY_MS = 1500;
const MAX_BATCH = 200;

let queue: ResearchEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

export function activeSession(): string | null {
  return storage.get(SESSION_KEY);
}

export function deviceKind(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const narrow = window.matchMedia?.("(max-width: 767px)")?.matches ?? false;
  return narrow || /Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop";
}

/** Starts a test session from a link. The participant always starts from a clean app. */
export function startSession(id: string): boolean {
  if (!/^[0-9a-f-]{8,64}$/i.test(id)) return false;
  if (activeSession() === id) return false;
  queue = [];
  clearProfile();
  storage.set(SESSION_KEY, id);
  track("session_started", { device: deviceKind() });
  return true;
}

export function stopSession(): void {
  void flush();
  storage.remove(SESSION_KEY);
}

export function track(type: ResearchEventType, meta?: ResearchEvent["meta"]): void {
  if (!activeSession()) return;
  queue.push({ type, at: new Date().toISOString(), ...(meta ? { meta } : {}) });
  if (!timer) {
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, FLUSH_DELAY_MS);
  }
}

export async function flush(useBeacon = false): Promise<void> {
  const id = activeSession();
  if (!id || queue.length === 0) return;
  const batch = queue.splice(0, MAX_BATCH);
  const url = `/api/research/sessions/${encodeURIComponent(id)}/events`;
  const body = JSON.stringify({ events: batch });
  if (useBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    return;
  }
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
    if (!res.ok && res.status >= 500) queue.unshift(...batch);
  } catch {
    queue.unshift(...batch);
  }
}

/** For tests. */
export function pendingEvents(): ResearchEvent[] {
  return [...queue];
}
