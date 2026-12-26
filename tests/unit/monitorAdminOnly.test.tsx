import { render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en/index";

const { appendMock, findSessionMock, readMetricsMock } = vi.hoisted(() => ({
  appendMock: vi.fn(),
  findSessionMock: vi.fn(),
  readMetricsMock: vi.fn(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: { session: { findUnique: findSessionMock } },
}));

vi.mock("../../lib/server/webVitals/localFileStore", () => ({
  appendLocalWebVital: appendMock,
  readLocalAggregatedMetrics: readMetricsMock,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "cr_session" ? { name, value: "session-token" } : undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("page:not-found");
  },
  redirect: (to: string) => {
    throw new Error(`page:redirect ${to}`);
  },
}));

vi.mock("../../app/(admin)/monitor/MonitorPageContent", () => ({
  default: () => <p>speed numbers</p>,
}));

import MonitorPage from "../../app/(admin)/monitor/page";
import { GET, POST } from "../../app/api/web-vitals/route";

const ADMIN = "ops@example.org";
const METRICS = { lcp: { count: 3 } };

function signIn(kind: "login" | "invite", email: string) {
  findSessionMock.mockResolvedValue({
    tokenHash: "hash",
    kind,
    inviteRuleIds: [],
    expiresAt: new Date(Date.now() + 60_000),
    pendingGuestClaimHashes: null,
    user: { id: "user-1", email },
  });
}

const read = () =>
  GET(new NextRequest("https://x.test/api/web-vitals"), undefined);

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
  vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
  vi.stubEnv("RULE_ADMIN_EMAILS", ADMIN);
  vi.stubEnv("WEB_VITALS_STORAGE", "local");
  appendMock.mockReset();
  readMetricsMock.mockReset().mockReturnValue(METRICS);
  findSessionMock.mockReset().mockResolvedValue(null);
});

afterEach(() => vi.unstubAllEnvs());

describe.each([
  ["someone who is not logged in", null],
  ["a named admin who only opened an invitation email", "invite"],
] as const)("%s", (_who, kind) => {
  beforeEach(() => {
    if (kind) signIn(kind, ADMIN);
  });

  it("goes from /monitor to login and back", async () => {
    await expect(MonitorPage()).rejects.toThrow(
      "page:redirect /login?next=/monitor",
    );
  });

  it("cannot read the numbers", async () => {
    expect((await read()).status).toBe(401);
    expect(readMetricsMock).not.toHaveBeenCalled();
  });

  it("can still send a number", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/web-vitals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          metric: "lcp",
          data: { value: 1200, rating: "good" },
          url: "https://x.test/",
          userAgent: "test",
          timestamp: "2026-11-10T12:00:00.000Z",
        }),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(appendMock).toHaveBeenCalledTimes(1);
  });
});

describe("someone with an ordinary login", () => {
  beforeEach(() => signIn("login", "member@example.org"));

  it("is told /monitor is for named admins", async () => {
    render(await MonitorPage());
    expect(
      screen.getByText(messages.pages.monitor.forbidden),
    ).toBeInTheDocument();
    expect(screen.queryByText("speed numbers")).not.toBeInTheDocument();
  });

  it("cannot read the numbers", async () => {
    expect((await read()).status).toBe(401);
    expect(readMetricsMock).not.toHaveBeenCalled();
  });
});

describe("a named admin who logged in", () => {
  beforeEach(() => signIn("login", ADMIN));

  it("opens /monitor", async () => {
    render(await MonitorPage());
    expect(screen.getByText("speed numbers")).toBeInTheDocument();
  });

  it("reads the numbers", async () => {
    const res = await read();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ metrics: METRICS, storage: "local" });
  });
});
