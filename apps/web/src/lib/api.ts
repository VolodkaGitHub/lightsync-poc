import type {
  CityAddress,
  CreateSessionBody,
  NearbyPoint,
  Observation,
  OutageDay,
  PlanRequestBody,
  PlanResponse,
  ResearchSummary,
  ServiceHealth,
  SessionView,
  StudyGroup,
  WeekDaySummary,
} from "@lightsync/contracts";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface HealthResponse {
  status: "ok" | "degraded";
  services: ServiceHealth[];
  time: string;
}

/** Nest errors look like { statusCode, message: string | string[] }. */
export function errorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message: unknown }).message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string" && message.length > 0) return message;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, "Немає зв'язку із сервером. Перевірте інтернет і спробуйте ще раз.");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) throw new ApiError(res.status, errorMessage(data, "Сервіс тимчасово недоступний"));
  return data as T;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const api = {
  health: () => request<HealthResponse>("/health"),
  /** The day the app shows by default: today before 15:00 on study days, otherwise the next study day (Kyiv time). */
  today: () => request<{ date: string }>("/today"),
  searchAddresses: (query: string) => request<CityAddress[]>(`/addresses?query=${encodeURIComponent(query)}`),
  groups: () => request<StudyGroup[]>("/groups"),
  outages: (date: string) => request<OutageDay>(`/outages?date=${encodeURIComponent(date)}`),
  plan: (body: PlanRequestBody) => request<PlanResponse>("/plan", json("POST", body)),
  week: (body: Omit<PlanRequestBody, "date" | "simulateAlert"> & { from?: string }) =>
    request<WeekDaySummary[]>("/plan/week", json("POST", body)),
  points: (lat: number, lng: number, limit = 12) => request<NearbyPoint[]>(`/points?lat=${lat}&lng=${lng}&limit=${limit}`),
  research: {
    create: (body: CreateSessionBody) => request<SessionView>("/research/sessions", json("POST", body)),
    list: () => request<SessionView[]>("/research/sessions"),
    get: (id: string) => request<SessionView>(`/research/sessions/${encodeURIComponent(id)}`),
    observe: (id: string, observation: Partial<Observation>) =>
      request<SessionView>(`/research/sessions/${encodeURIComponent(id)}/observation`, json("PATCH", observation)),
    finish: (id: string) => request<SessionView>(`/research/sessions/${encodeURIComponent(id)}/finish`, { method: "POST" }),
    exclude: (id: string, excluded: boolean) =>
      request<SessionView>(`/research/sessions/${encodeURIComponent(id)}/exclude`, json("PATCH", { excluded })),
    summary: () => request<ResearchSummary>("/research/summary"),
  },
};
