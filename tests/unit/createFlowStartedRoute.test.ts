import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { executeRawMock } = vi.hoisted(() => ({ executeRawMock: vi.fn() }));

vi.mock("../../lib/server/db", () => ({
  prisma: { $executeRaw: executeRawMock },
}));

import { POST } from "../../app/api/create-flow/started/route";
import { logger } from "../../lib/logger";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";

const HOUR_MS = 60 * 60 * 1000;

function start(network: string, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest("https://x.test/api/create-flow/started", {
      method: "POST",
      headers: { "x-forwarded-for": `${network}, 10.0.0.1`, ...headers },
    }),
    undefined,
  );
}

async function statuses(times: number, network: (_i: number) => string) {
  const seen: Record<number, number> = {};
  for (let i = 0; i < times; i += 1) {
    const { status } = await start(network(i));
    seen[status] = (seen[status] ?? 0) + 1;
  }
  return seen;
}

describe("POST /api/create-flow/started", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2027-02-03T12:00:00Z"),
    });
    pruneRateLimitKeys(Date.now() + 48 * HOUR_MS);
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
    executeRawMock.mockReset().mockResolvedValue(1);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("adds one and answers with nothing", async () => {
    const res = await start("203.0.113.1");
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(executeRawMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(executeRawMock.mock.calls)).not.toContain(
      "203.0.113",
    );
  });

  it("refuses other websites", async () => {
    const res = await start("203.0.113.1", {
      origin: "https://elsewhere.test",
      "sec-fetch-site": "cross-site",
    });
    expect(res.status).toBe(403);
    expect(executeRawMock).not.toHaveBeenCalled();
  });

  it("takes 40 an hour from one network, and others still count", async () => {
    expect(await statuses(41, () => "203.0.113.1")).toEqual({
      204: 40,
      429: 1,
    });
    expect((await start("203.0.113.2")).status).toBe(204);
    vi.setSystemTime(Date.now() + HOUR_MS + 1);
    expect((await start("203.0.113.1")).status).toBe(204);
  });

  it("takes 200 an hour in all and warns once, without the network", async () => {
    const warned = vi.spyOn(logger, "warn").mockImplementation(() => {});
    expect(await statuses(210, (i) => `198.51.100.${i}`)).toEqual({
      204: 200,
      429: 10,
    });
    expect(executeRawMock).toHaveBeenCalledTimes(200);
    expect(warned).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warned.mock.calls)).not.toContain("198.51.100");
  });

  it("still answers when the total cannot be written, and logs no details", async () => {
    const logged = vi.spyOn(logger, "error").mockImplementation(() => {});
    executeRawMock.mockRejectedValue(new Error("near rosa@example.org"));
    expect((await start("203.0.113.1")).status).toBe(204);
    expect(logged).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logged.mock.calls)).not.toContain("rosa");
  });

  it.each([
    ["19 January 2027 in Denver by default", undefined, "2027-01-19T07:00:00Z"],
    ["the setting", "2027-01-20T09:30:00-07:00", "2027-01-20T16:30:00Z"],
    [
      "the default when the setting has no zone",
      "2027-01-20T09:30:00",
      "2027-01-19T07:00:00Z",
    ],
    [
      "the default when the setting is only a day",
      "2027-01-20",
      "2027-01-19T07:00:00Z",
    ],
  ])("begins at %s", async (_name, setting, start_) => {
    if (setting) vi.stubEnv("WEEKLY_COUNTS_START", setting);
    vi.setSystemTime(Date.parse(start_) - 1);
    expect((await start("203.0.113.1")).status).toBe(204);
    expect(executeRawMock).not.toHaveBeenCalled();
    vi.setSystemTime(Date.parse(start_));
    expect((await start("203.0.113.1")).status).toBe(204);
    expect(executeRawMock).toHaveBeenCalledTimes(1);
  });
});
