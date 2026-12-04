import type { PlanResponse, WeekDaySummary } from "@lightsync/contracts";
import type { Profile } from "@/lib/profile";

export const profile: Profile = {
  homeAddressId: "shevchenka-120",
  homeLabel: "вул. Шевченка, 120",
  homeQueue: "1.1",
  homeLat: 49.8512,
  homeLng: 23.9721,
  groupId: "pzip-11",
  groupName: "ПЗІП-11",
  formatOverrides: {},
  simulateAlert: false,
  createdAt: "2026-12-05T09:00:00.000Z",
};

export const plan: PlanResponse = {
  date: "2026-12-07",
  homeQueue: "1.1",
  campusQueue: "2.1",
  classes: [
    { id: "p1", date: "2026-12-07", pair: 1, start: "08:30", end: "09:50", title: "Архітектура програмного забезпечення", kind: "lecture", format: "online" },
    { id: "p2", date: "2026-12-07", pair: 2, start: "10:05", end: "11:25", title: "Архітектура програмного забезпечення", kind: "lab", format: "online" },
    { id: "p4", date: "2026-12-07", pair: 4, start: "13:15", end: "14:35", title: "Інновації та підприємництво в ІПЗ", kind: "practice", format: "offline", room: "211 ГК" },
  ],
  outages: {
    home: [
      { queue: "1.1", date: "2026-12-07", start: "00:00", end: "02:00", kind: "scheduled" },
      { queue: "1.1", date: "2026-12-07", start: "10:00", end: "14:00", kind: "scheduled" },
    ],
    campus: [{ queue: "2.1", date: "2026-12-07", start: "08:00", end: "12:00", kind: "scheduled" }],
  },
  alerts: [],
  conflicts: [
    {
      id: "p2:outage:10:00",
      classId: "p2",
      classTitle: "Архітектура програмного забезпечення",
      classStart: "10:05",
      classEnd: "11:25",
      classKind: "lab",
      classFormat: "online",
      cause: "outage",
      place: "home",
      windowStart: "10:00",
      windowEnd: "14:00",
      overlapStart: "10:05",
      overlapEnd: "11:25",
      overlapMinutes: 80,
      coverage: 1,
      startsDuringClass: false,
      severity: "critical",
      headline: "Пара «Архітектура програмного забезпечення» о 10:05 потрапляє у відключення 10:00-14:00",
    },
  ],
  actions: [
    { id: "charge-home", kind: "charge", title: "Заряди ноутбук і павербанк", detail: "Світла вдома не буде 10:00-14:00", dueAt: "09:30", dueDay: "same", conflictIds: ["p2:outage:10:00"] },
    {
      id: "notify-p2",
      kind: "notify",
      title: "Попередь викладача про можливу втрату зв'язку",
      detail: "Пара «Архітектура програмного забезпечення» о 10:05",
      dueAt: "09:55",
      dueDay: "same",
      conflictIds: ["p2:outage:10:00"],
      template: "Добрий день! Я з групи ПЗІП-11.",
    },
  ],
  signal: {
    sendAt: "07:00",
    sendDay: "same",
    title: "Пара під загрозою",
    body: "Пара «Архітектура програмного забезпечення» о 10:05 збігається з відключенням 10:00-14:00. Заряди ноутбук і павербанк до 09:30.",
  },
  nearbyPoints: [
    { id: "pt-shevchenka", name: "Пункт незламності на Шевченка", type: "invincibility", address: "вул. Шевченка, 111", lat: 49.851, lng: 23.974, opens: "00:00", closes: "24:00", amenities: ["зарядка"], distanceKm: 0.1, walkMinutes: 3 },
  ],
  generatedAt: "2026-12-05T09:00:00.000Z",
  context: {
    group: { id: "pzip-11", name: "ПЗІП-11", university: "НУ «Львівська політехніка»", campusAddressId: "lpnu-main", campusLabel: "Головний корпус" },
    home: { id: "shevchenka-120", city: "Львів", street: "вул. Шевченка", house: "120", label: "вул. Шевченка, 120", district: "Шевченківський", queue: "1.1", lat: 49.8512, lng: 23.9721, tags: ["home"] },
    campus: { id: "lpnu-main", city: "Львів", street: "вул. Степана Бандери", house: "12", label: "вул. Степана Бандери, 12", district: "Франківський", queue: "2.1", lat: 49.8357, lng: 24.0144, tags: ["campus"] },
  },
};

export const week: WeekDaySummary[] = [
  { date: "2026-12-07", classes: 3, conflicts: 1, critical: 1 },
  { date: "2026-12-08", classes: 3, conflicts: 0, critical: 0 },
  { date: "2026-12-09", classes: 3, conflicts: 2, critical: 0 },
  { date: "2026-12-10", classes: 3, conflicts: 1, critical: 1 },
  { date: "2026-12-11", classes: 2, conflicts: 0, critical: 0 },
];
