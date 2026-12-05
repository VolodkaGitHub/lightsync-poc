import type { HHMM, ISODate } from './time';

/* ---------- Outages (outage-service) ---------- */

export const QUEUE_IDS = ['1.1', '1.2', '2.1', '2.2', '3.1', '3.2', '4.1', '4.2', '5.1', '5.2', '6.1', '6.2'] as const;
export type QueueId = (typeof QUEUE_IDS)[number];

export function isQueueId(value: unknown): value is QueueId {
  return typeof value === 'string' && (QUEUE_IDS as readonly string[]).includes(value);
}

export type AddressTag = 'campus' | 'dorm' | 'home';

export interface CityAddress {
  id: string;
  city: string;
  street: string;
  house: string;
  label: string;
  district: string;
  queue: QueueId;
  lat: number;
  lng: number;
  tags: AddressTag[];
  note?: string;
}

export type OutageKind = 'scheduled' | 'emergency';

export interface OutageWindow {
  queue: QueueId;
  date: ISODate;
  start: HHMM;
  end: HHMM;
  kind: OutageKind;
}

export interface OutageDay {
  date: ISODate;
  city: string;
  source: string;
  publishedAt: string;
  windows: OutageWindow[];
}

export interface AirAlert {
  id: string;
  date: ISODate;
  start: HHMM;
  end: HHMM;
  region: string;
  simulated: boolean;
}

/* ---------- Timetable (schedule-service) ---------- */

export type ClassFormat = 'online' | 'offline';
export type ClassKind = 'lecture' | 'practice' | 'lab' | 'test';

export const CLASS_KIND_UK: Record<ClassKind, string> = {
  lecture: 'лекція',
  practice: 'практика',
  lab: 'лабораторна',
  test: 'контрольна',
};

export interface StudyGroup {
  id: string;
  name: string;
  university: string;
  campusAddressId: string;
  campusLabel: string;
}

export interface ClassSession {
  id: string;
  groupId?: string;
  date: ISODate;
  pair: number;
  start: HHMM;
  end: HHMM;
  title: string;
  kind: ClassKind;
  format: ClassFormat;
  room?: string;
}

/* ---------- Plan (planner-service) ---------- */

export type ConflictCause = 'outage' | 'alert';
export type Severity = 'critical' | 'high' | 'medium';
export type PlaceKind = 'home' | 'campus';

export interface Conflict {
  id: string;
  classId: string;
  classTitle: string;
  classStart: HHMM;
  classEnd: HHMM;
  classKind: ClassKind;
  classFormat: ClassFormat;
  cause: ConflictCause;
  place: PlaceKind;
  windowStart: HHMM;
  windowEnd: HHMM;
  overlapStart: HHMM;
  overlapEnd: HHMM;
  overlapMinutes: number;
  /** Share of the class that falls into the outage, 0..1. */
  coverage: number;
  startsDuringClass: boolean;
  severity: Severity;
  headline: string;
}

export type ActionKind = 'charge' | 'download' | 'connectivity' | 'move' | 'notify' | 'check';

export interface PlanAction {
  id: string;
  kind: ActionKind;
  title: string;
  detail: string;
  dueAt: HHMM;
  /** "previous" means the evening before the class day. */
  dueDay: 'same' | 'previous';
  conflictIds: string[];
  pointId?: string;
  template?: string;
}

export type PowerPointType = 'coworking' | 'cafe' | 'invincibility' | 'library';

export const POWER_POINT_TYPE_UK: Record<PowerPointType, string> = {
  coworking: 'коворкінг',
  cafe: "кав'ярня з генератором",
  invincibility: 'пункт незламності',
  library: 'бібліотека',
};

export interface PowerPoint {
  id: string;
  name: string;
  type: PowerPointType;
  address: string;
  lat: number;
  lng: number;
  opens: HHMM;
  closes: HHMM;
  amenities: string[];
}

export interface NearbyPoint extends PowerPoint {
  distanceKm: number;
  walkMinutes: number;
}

export interface SignalPreview {
  sendAt: HHMM;
  sendDay: 'same' | 'previous';
  title: string;
  body: string;
}

export interface PlanInput {
  date: ISODate;
  groupName: string;
  homeQueue: QueueId;
  campusQueue: QueueId;
  home?: { lat: number; lng: number } | null;
  classes: ClassSession[];
  homeWindows: OutageWindow[];
  campusWindows: OutageWindow[];
  alerts?: AirAlert[];
  /** Minutes before the risk starts when the push would be sent (default 180). */
  leadMinutes?: number;
}

export interface DayPlan {
  date: ISODate;
  homeQueue: QueueId;
  campusQueue: QueueId;
  classes: ClassSession[];
  outages: { home: OutageWindow[]; campus: OutageWindow[] };
  alerts: AirAlert[];
  conflicts: Conflict[];
  actions: PlanAction[];
  signal: SignalPreview | null;
  nearbyPoints: NearbyPoint[];
  generatedAt: string;
}

/* ---------- Gateway API ---------- */

export interface PlanRequestBody {
  date?: ISODate;
  homeAddressId: string;
  groupId: string;
  formatOverrides?: Record<string, ClassFormat>;
  simulateAlert?: boolean;
}

export interface PlanResponse extends DayPlan {
  context: {
    group: StudyGroup;
    home: CityAddress;
    campus: CityAddress;
  };
}

export interface WeekDaySummary {
  date: ISODate;
  classes: number;
  conflicts: number;
  critical: number;
}

export interface ServiceHealth {
  service: string;
  status: 'ok' | 'down';
  latencyMs?: number;
  error?: string;
}

/* ---------- Research sessions (research-service) ---------- */

export const RESEARCH_EVENT_TYPES = [
  'session_started',
  'setup_started',
  'address_searched',
  'address_selected',
  'group_selected',
  'setup_completed',
  'signal_viewed',
  'day_changed',
  'conflict_opened',
  'plan_viewed',
  'action_toggled',
  'point_opened',
  'message_copied',
  'task_finished',
] as const;
export type ResearchEventType = (typeof RESEARCH_EVENT_TYPES)[number];

export interface ResearchEvent {
  type: ResearchEventType;
  at: string;
  meta?: Record<string, string | number | boolean | null>;
}

export type ResearchScenario = 'signal' | 'baseline';

export interface Observation {
  identifiedClass: boolean | null;
  identifiedTime: boolean | null;
  namedAction: boolean | null;
  neededHelp: boolean | null;
  quote: string;
  usability: string;
  notes: string;
}

export const EMPTY_OBSERVATION: Observation = {
  identifiedClass: null,
  identifiedTime: null,
  namedAction: null,
  neededHelp: null,
  quote: '',
  usability: '',
  notes: '',
};

/** What the participant answers in the app at the end of an unmoderated test. */
export interface ParticipantAnswers {
  affectedClass: string;
  outageTime: string;
  action: string;
  difficulties: string;
  /** "How useful would such a signal be?" 1-5, or null when skipped. */
  usefulness: number | null;
  submittedAt: string;
}

export type AnswersBody = Omit<ParticipantAnswers, 'submittedAt'>;

export interface ResearchSession {
  id: string;
  participant: string;
  scenario: ResearchScenario;
  device: 'mobile' | 'desktop' | 'unknown';
  status: 'active' | 'finished';
  excluded: boolean;
  createdAt: string;
  finishedAt: string | null;
  events: ResearchEvent[];
  observation: Observation;
  answers: ParticipantAnswers | null;
}

export interface SessionMetrics {
  timeToSetupSec: number | null;
  timeToSignalSec: number | null;
  timeToPlanSec: number | null;
  totalSec: number | null;
  addressSearches: number;
  conflictsOpened: number;
  actionsChecked: number;
}

export interface SessionView extends ResearchSession {
  metrics: SessionMetrics;
  /** null until the facilitator has filled in the observation. */
  success: boolean | null;
}

export interface ResearchSummary {
  sessions: number;
  evaluated: number;
  successes: number;
  requiredShare: number;
  required: number;
  /** null while fewer than 3 participants are evaluated. */
  met: boolean | null;
  medianTimeToSignalSec: number | null;
  medianTimeToPlanSec: number | null;
}

export interface CreateSessionBody {
  participant: string;
  scenario?: ResearchScenario;
  device?: 'mobile' | 'desktop' | 'unknown';
}
