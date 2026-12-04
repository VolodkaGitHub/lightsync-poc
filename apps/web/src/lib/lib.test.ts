import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { profile } from "@/test/fixtures";
import { api, ApiError, errorMessage } from "./api";
import { capitalize, dueLabel, formatDayLong, formatSeconds, formatWeekdayShort, plural, SEVERITY_LABEL } from "./format";
import { clearProfile, parseProfile, PROFILE_KEY, profileStore, readChecklist, saveProfile, updateProfile, writeChecklist } from "./profile";
import { activeSession, demoDate, flush, pendingEvents, setDemoDate, startSession, stopSession, track } from "./research";

const SESSION = "0a1b2c3d-1111-2222-3333-444455556666";

describe("format", () => {
  it("formats Ukrainian dates", () => {
    expect(formatDayLong("2026-12-07")).toBe("понеділок, 7 грудня");
    expect(capitalize(formatDayLong("2026-12-07"))).toBe("Понеділок, 7 грудня");
    expect(formatWeekdayShort("2026-12-07")).toBe("Пн");
  });

  it("formats deadlines, durations and plurals", () => {
    expect(dueLabel({ dueAt: "09:30", dueDay: "same" })).toBe("до 09:30");
    expect(dueLabel({ dueAt: "21:00", dueDay: "previous" })).toBe("звечора, до 21:00");
    expect(formatSeconds(null)).toBe("-");
    expect(formatSeconds(42)).toBe("42 с");
    expect(formatSeconds(120)).toBe("2 хв");
    expect(formatSeconds(125)).toBe("2 хв 5 с");
    expect([1, 2, 5, 11, 21, 22].map((n) => plural(n, "пара", "пари", "пар"))).toEqual(["пара", "пари", "пар", "пар", "пара", "пари"]);
    expect(SEVERITY_LABEL.critical).toBe("Критично");
  });
});

describe("profile storage", () => {
  it("saves, updates and clears the profile with checklists", () => {
    expect(profileStore.getSnapshot()).toBeNull();
    saveProfile(profile);
    expect(profileStore.getSnapshot()?.homeQueue).toBe("1.1");
    updateProfile({ simulateAlert: true });
    expect(profileStore.getSnapshot()?.simulateAlert).toBe(true);
    writeChecklist("2026-12-07", ["charge-home", "charge-home", "move"]);
    expect(readChecklist("2026-12-07")).toEqual(["charge-home", "move"]);
    clearProfile();
    expect(profileStore.getSnapshot()).toBeNull();
    expect(readChecklist("2026-12-07")).toEqual([]);
  });

  it("rejects broken or foreign data", () => {
    expect(parseProfile(JSON.stringify({ homeAddressId: "a", groupId: "b", homeQueue: "9.9" }))).toBeNull();
    window.localStorage.setItem(PROFILE_KEY, "{not json");
    expect(profileStore.getSnapshot()).toBeNull();
    window.localStorage.setItem("lightsync.checklist.2026-12-07", '"x"');
    expect(readChecklist("2026-12-07")).toEqual([]);
    const parsed = parseProfile(JSON.stringify({ homeAddressId: "a", groupId: "b", homeQueue: "3.1" }));
    expect(parsed).toMatchObject({ homeLat: null, formatOverrides: {}, simulateAlert: false });
  });
});

describe("research tracking", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ accepted: 1 }), { status: 201 })));
  });
  afterEach(() => {
    stopSession();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does nothing without an active session", () => {
    track("plan_viewed");
    expect(pendingEvents()).toEqual([]);
  });

  it("starts a clean session and sends events in batches", async () => {
    saveProfile(profile);
    expect(startSession(SESSION)).toBe(true);
    expect(startSession(SESSION)).toBe(false);
    expect(profileStore.getSnapshot()).toBeNull();
    expect(activeSession()).toBe(SESSION);

    track("signal_viewed", { conflicts: 1 });
    expect(pendingEvents().map((e) => e.type)).toEqual(["session_started", "signal_viewed"]);
    await vi.advanceTimersByTimeAsync(1600);

    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`/api/research/sessions/${SESSION}/events`);
    expect(JSON.parse(String((init as RequestInit).body)).events).toHaveLength(2);
    expect(pendingEvents()).toEqual([]);
  });

  it("keeps events when the network fails", async () => {
    startSession(SESSION);
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
    await flush();
    expect(pendingEvents()).toHaveLength(1);
  });

  it("rejects malformed session ids and pins the scenario day", () => {
    expect(startSession("<script>")).toBe(false);
    setDemoDate("2026-12-07");
    expect(demoDate()).toBe("2026-12-07");
    setDemoDate("tomorrow");
    expect(demoDate()).toBeNull();
  });
});

describe("api client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads Nest error messages", () => {
    expect(errorMessage({ message: ["groupId must be a string"] }, "x")).toBe("groupId must be a string");
    expect(errorMessage({ message: "Адресу не знайдено" }, "x")).toBe("Адресу не знайдено");
    expect(errorMessage(null, "fallback")).toBe("fallback");
  });

  it("returns JSON and throws ApiError with the server message", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify([{ id: "pzip-11" }]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({ statusCode: 404, message: "Групу не знайдено" }), { status: 404 }))
        .mockRejectedValueOnce(new TypeError("Failed to fetch")),
    );
    await expect(api.groups()).resolves.toEqual([{ id: "pzip-11" }]);
    await expect(api.groups()).rejects.toMatchObject({ status: 404, message: "Групу не знайдено" });
    const offline = await api.groups().catch((e: unknown) => e);
    expect(offline).toBeInstanceOf(ApiError);
    expect((offline as ApiError).status).toBe(0);
  });
});
