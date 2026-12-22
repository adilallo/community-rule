import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const getWebVitalsStorageModeMock = vi.fn();

vi.mock("../../lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/webVitals/mode", () => ({
  getWebVitalsStorageMode: () => getWebVitalsStorageModeMock(),
}));

vi.mock("../../lib/server/webVitals/localFileStore", () => ({
  appendLocalWebVital: vi.fn(),
  readLocalAggregatedMetrics: () => ({}),
}));

import { GET } from "../../app/api/web-vitals/route";

describe("GET /api/web-vitals", () => {
  beforeEach(() => {
    isDatabaseConfiguredMock.mockReset();
    getSessionUserMock.mockReset();
    getWebVitalsStorageModeMock.mockReset();
    isDatabaseConfiguredMock.mockReturnValue(true);
    getWebVitalsStorageModeMock.mockReturnValue("local");
  });

  it("rejects logged-out requests", async () => {
    getSessionUserMock.mockResolvedValue(null);
    const res = await GET(
      new NextRequest("https://x.test/api/web-vitals"),
      undefined,
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("unauthorized");
  });
});
