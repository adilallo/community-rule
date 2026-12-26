import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionMock = vi.fn();
const getInviteSessionMock = vi.fn();
const listGuestRulesMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSession: () => getSessionMock(),
  getInviteSession: () => getInviteSessionMock(),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  listGuestRulesByClaimHashes: (...args: unknown[]) =>
    listGuestRulesMock(...args),
}));

import { GET } from "../../app/api/auth/session/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionMock.mockReset();
  getInviteSessionMock.mockReset().mockResolvedValue(null);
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

  it("gives an invitation session its address, no user, and is never stored", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionMock.mockResolvedValueOnce(null);
    getInviteSessionMock.mockResolvedValueOnce({
      user: { id: "u1", email: "invited@example.com" },
      ruleIds: ["rule-1"],
    });
    const res = await GET(
      new NextRequest("https://x.test/api/auth/session"),
      undefined,
    );
    expect(await res.json()).toEqual({
      user: null,
      invitedEmail: "invited@example.com",
    });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(listGuestRulesMock).not.toHaveBeenCalled();
  });

  it("returns the signed-in user and pending guest Rules", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionMock.mockResolvedValueOnce({
      user: { id: "u1", email: "member@example.com" },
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
