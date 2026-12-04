// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { GET, POST } from "./route";

const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });

describe("API proxy route", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("forwards GET requests with the query string to the gateway", async () => {
    vi.stubEnv("GATEWAY_URL", "http://gateway.internal:4000/");
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify([{ id: "x" }]), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(new Request("http://web/api/addresses?query=a%20b") as unknown as NextRequest, ctx(["addresses"]));
    expect(fetchMock.mock.calls[0][0]).toBe("http://gateway.internal:4000/api/addresses?query=a%20b");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(await res.json()).toEqual([{ id: "x" }]);
  });

  it("forwards bodies and status codes", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ message: "bad" }), { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    const req = new Request("http://web/api/plan", { method: "POST", body: JSON.stringify({ a: 1 }), headers: { "content-type": "application/json" } });
    const res = await POST(req as unknown as NextRequest, ctx(["plan"]));
    const calls = fetchMock.mock.calls as unknown as Array<[string, RequestInit]>;
    expect(calls[0][0]).toBe("http://127.0.0.1:4000/api/plan");
    expect(calls[0][1].body).toBe('{"a":1}');
    expect(res.status).toBe(400);
  });

  it("answers 502 when the gateway is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("ECONNREFUSED"))));
    const res = await GET(new Request("http://web/api/health") as unknown as NextRequest, ctx(["health"]));
    expect(res.status).toBe(502);
    expect((await res.json()).message).toContain("недоступний");
  });
});
