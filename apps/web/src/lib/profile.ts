"use client";

import { useSyncExternalStore } from "react";
import { isQueueId } from "@lightsync/contracts";
import type { ClassFormat, QueueId } from "@lightsync/contracts";
import { createStoredValue, storage } from "./storage";

export interface Profile {
  homeAddressId: string;
  homeLabel: string;
  homeQueue: QueueId;
  /** Approximate coordinates of the demo address, for the map of places with power. */
  homeLat: number | null;
  homeLng: number | null;
  groupId: string;
  groupName: string;
  /** Per-class "online/offline" changes made by the user, keyed by class id. */
  formatOverrides: Record<string, ClassFormat>;
  simulateAlert: boolean;
  createdAt: string;
}

export const PROFILE_KEY = "lightsync.profile.v1";
const CHECKLIST_PREFIX = "lightsync.checklist.";

export function parseProfile(raw: string): Profile | null {
  const p = JSON.parse(raw) as Partial<Profile>;
  if (!p || typeof p.homeAddressId !== "string" || typeof p.groupId !== "string" || !isQueueId(p.homeQueue)) return null;
  return {
    homeAddressId: p.homeAddressId,
    homeLabel: String(p.homeLabel ?? ""),
    homeQueue: p.homeQueue,
    homeLat: typeof p.homeLat === "number" ? p.homeLat : null,
    homeLng: typeof p.homeLng === "number" ? p.homeLng : null,
    groupId: p.groupId,
    groupName: String(p.groupName ?? ""),
    formatOverrides: p.formatOverrides && typeof p.formatOverrides === "object" ? p.formatOverrides : {},
    simulateAlert: Boolean(p.simulateAlert),
    createdAt: String(p.createdAt ?? new Date(0).toISOString()),
  };
}

const store = createStoredValue<Profile>(PROFILE_KEY, parseProfile);

export const profileStore = store;

/** undefined while rendering on the server / before hydration, null when there is no profile. */
export function useProfile(): Profile | null | undefined {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => undefined);
}

export function saveProfile(profile: Profile): void {
  store.set(profile);
}

export function updateProfile(patch: Partial<Profile>): void {
  const current = store.getSnapshot();
  if (current) store.set({ ...current, ...patch });
}

export function clearProfile(): void {
  store.set(null);
  for (const key of storage.keys()) if (key.startsWith(CHECKLIST_PREFIX)) storage.remove(key);
}

/* ---------- Checklist of plan actions, per date ---------- */

export function checklistKey(date: string): string {
  return `${CHECKLIST_PREFIX}${date}`;
}

export function readChecklist(date: string): string[] {
  try {
    const raw = storage.get(checklistKey(date));
    const value = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function writeChecklist(date: string, done: string[]): void {
  storage.set(checklistKey(date), JSON.stringify([...new Set(done)]));
}
