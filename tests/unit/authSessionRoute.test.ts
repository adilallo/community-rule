import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionMock = vi.fn();
const listGuestRulesMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSession: () => getSessionMock(),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  listGuestRulesByClaimHashes: (...args: unknown[]) =>
    listGuestRulesMock(...args),
}));

import { GET } from "../../app/api/auth/session/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionMock.mockReset();
  listGuestRulesMock.mockReset();
  listGuestRulesMock.mockResolvedValue([]);
});

describe("GET /api/auth/session", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await GET(
      new NextRequest("https://x.test/api/auth/session"),
      undefined,
    );
    expect(res.status).toBe(503);
    expect(getSessionMock).not.toHaveBeenCalled();
  });

  it("returns user null when there is no session", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/auth/session"),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: null });
  });

  it("returns the signed-in user, session kind, and pending guest Rules", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionMock.mockResolvedValueOnce({
      user: { id: "u1", email: "member@example.com" },
      kind: "login",
      tokenHash: "th",
      pendingGuestClaimHashes: ["abc"],
    });
    listGuestRulesMock.mockResolvedValueOnce([
      { id: "r1", title: "Garden norms" },
    ]);
    const res = await GET(
      new NextRequest("https://x.test/api/auth/session"),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      user: { id: "u1", email: "member@example.com" },
      sessionKind: "login",
      pendingGuestRules: [{ id: "r1", title: "Garden norms" }],
    });
  });

  it("forwards an incoming x-request-id on the response", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/auth/session", {
        headers: { "x-request-id": "req_session-1" },
      }),
      undefined,
    );
    expect(res.headers.get("x-request-id")).toBe("req_session-1");
  });
});
