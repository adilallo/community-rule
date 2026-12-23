import { readdirSync } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    set: () => undefined,
    delete: () => undefined,
  }),
}));

import { apiRoute } from "../../lib/server/apiRoute";
import { readLimitedJson } from "../../lib/server/validation/requestBody";

const SITE = "https://staging.communityrule.info";
const SIBLING = "https://analytics.communityrule.info";
/** What standalone sees behind Cloudron's proxy: the bind address. */
const INTERNAL = "http://0.0.0.0:3000";
const MUTATING = ["POST", "PUT", "PATCH", "DELETE"] as const;

type RouteModule = Partial<
  Record<string, (_request: NextRequest, _ctx: unknown) => Promise<NextResponse>>
>;
const API_DIR = path.join(process.cwd(), "app/api");
const routeFiles = readdirSync(API_DIR, {
  recursive: true,
  encoding: "utf8",
}).filter((file) => path.basename(file) === "route.ts");

const handler = vi.fn(async () => NextResponse.json({ ok: true }));
const route = apiRoute("test.crossSite", handler);

async function send(
  headers: Record<string, string>,
  { method = "POST", url = `${INTERNAL}/api/x` } = {},
) {
  handler.mockClear();
  const res = await route(new NextRequest(url, { method, headers }), undefined);
  return { status: res.status, ran: handler.mock.calls.length === 1, res };
}

beforeEach(() => {
  vi.stubEnv("CLOUDRON_APP_ORIGIN", SITE);
  vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("state-changing requests from another site", () => {
  it.each([
    [
      "another site",
      { "sec-fetch-site": "cross-site", origin: "https://evil.example" },
    ],
    ["a sibling host", { "sec-fetch-site": "same-site", origin: SIBLING }],
    ["a sibling host with no Sec-Fetch-Site", { origin: SIBLING }],
    ["another site with no Sec-Fetch-Site", { origin: "https://evil.example" }],
    [
      "the site's name on plain http",
      { origin: "http://staging.communityrule.info" },
    ],
    ["an opaque origin", { origin: "null" }],
    ["an unreadable origin", { origin: "not a url" }],
    [
      "another site naming itself in X-Forwarded-Host",
      {
        origin: "https://evil.example",
        host: "evil.example",
        "x-forwarded-host": "evil.example",
        "x-forwarded-proto": "https",
      },
    ],
  ])("refuses %s before the handler runs", async (_name, headers) => {
    for (const method of MUTATING) {
      const { status, ran, res } = await send(headers, { method });
      expect(status).toBe(403);
      expect(ran).toBe(false);
      expect(res.headers.get("x-request-id")).toBeTruthy();
      expect(await res.json()).toMatchObject({ error: { code: "forbidden" } });
    }
  });

  it.each([
    ["the site's own pages", { "sec-fetch-site": "same-origin", origin: SITE }],
    ["the site's own pages with no Sec-Fetch-Site", { origin: SITE }],
    ["a request the person started", { "sec-fetch-site": "none" }],
    ["a caller that sends neither header", {}],
  ])("accepts %s", async (_name, headers) => {
    for (const method of MUTATING) {
      expect(await send(headers, { method })).toMatchObject({
        status: 200,
        ran: true,
      });
    }
  });

  it("leaves reads alone", async () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      const { ran } = await send(
        { "sec-fetch-site": "cross-site", origin: "https://evil.example" },
        { method },
      );
      expect(ran).toBe(true);
    }
  });

  describe("with no configured site address", () => {
    beforeEach(() => vi.stubEnv("CLOUDRON_APP_ORIGIN", ""));

    it.each([
      ["localhost dev", "http://localhost:3110", { host: "localhost:3110" }],
      ["Playwright", "http://127.0.0.1:3010", { host: "127.0.0.1:3010" }],
      [
        "a browser on localhost against a 127.0.0.1 bind",
        "http://localhost:3010",
        { host: "localhost:3010" },
      ],
      [
        "a proxy",
        "https://preview.example",
        { "x-forwarded-host": "preview.example", "x-forwarded-proto": "https" },
      ],
    ])("accepts own pages on %s", async (_name, origin, headers) => {
      const { ran } = await send(
        { origin, ...headers },
        { url: "http://127.0.0.1:3010/api/x" },
      );
      expect(ran).toBe(true);
    });

    it("refuses another port and another site", async () => {
      for (const origin of ["http://127.0.0.1:6110", "https://evil.example"]) {
        const { status } = await send(
          { origin, host: "127.0.0.1:3010" },
          { url: "http://127.0.0.1:3010/api/x" },
        );
        expect(status).toBe(403);
      }
    });
  });

  it("covers every state-changing handler under app/api", async () => {
    const seen: string[] = [];
    const reached: string[] = [];
    for (const file of routeFiles) {
      const mod = (await import(
        /* @vite-ignore */ path.join(API_DIR, file)
      )) as RouteModule;
      for (const method of MUTATING) {
        const handle = mod[method];
        if (!handle) continue;
        const name = `${method} ${file}`;
        seen.push(name);
        const res = await handle(
          new NextRequest(`${INTERNAL}/api/x?token=${"t".repeat(43)}`, {
            method,
            headers: { "sec-fetch-site": "same-site", origin: SIBLING },
          }),
          { params: Promise.resolve({}) },
        );
        if (res.status !== 403) reached.push(`${name} ${res.status}`);
      }
    }
    expect(seen.length).toBeGreaterThanOrEqual(28);
    expect(reached).toEqual([]);
  });
});

describe("JSON bodies", () => {
  const read = (type: string | null, body: BodyInit = '{"a":1}') => {
    const request = new NextRequest(`${INTERNAL}/api/x`, {
      method: "POST",
      body,
    });
    if (type === null) request.headers.delete("content-type");
    else request.headers.set("content-type", type);
    return readLimitedJson(request);
  };

  it.each([
    "application/json",
    "application/json; charset=utf-8",
    "Application/JSON",
  ])("reads %s", async (type) => {
    expect(await read(type)).toEqual({ ok: true, value: { a: 1 } });
  });

  // A form or script on another site can send these without a preflight.
  it.each([
    "text/plain",
    "text/plain; application/json",
    "application/x-www-form-urlencoded",
    "multipart/form-data; boundary=x",
    null,
  ])("refuses %s", async (type) => {
    const result = await read(type);
    expect(result.ok).toBe(false);
    if (result.ok === false) expect(result.response.status).toBe(415);
  });
});
