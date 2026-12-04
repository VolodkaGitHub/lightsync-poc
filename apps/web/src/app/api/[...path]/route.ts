import type { NextRequest } from "next/server";

/**
 * Same-origin proxy to the API gateway. The browser talks only to the web app; on Railway the
 * gateway stays on the private network (GATEWAY_URL=http://gateway.railway.internal:4000).
 */
const PASS_HEADERS = ["content-type", "content-disposition", "cache-control"];

function gatewayUrl(): string {
  return (process.env.GATEWAY_URL ?? "http://127.0.0.1:4000").replace(/\/+$/, "");
}

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await context.params;
  const search = new URL(request.url).search;
  const target = `${gatewayUrl()}/api/${path.map(encodeURIComponent).join("/")}${search}`;
  const hasBody = !["GET", "HEAD"].includes(request.method);

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers: {
        "content-type": request.headers.get("content-type") ?? "application/json",
        accept: request.headers.get("accept") ?? "*/*",
      },
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const headers = new Headers();
    for (const name of PASS_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(await upstream.arrayBuffer(), { status: upstream.status, headers });
  } catch {
    return Response.json({ statusCode: 502, message: "API LightSync тимчасово недоступний" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };
