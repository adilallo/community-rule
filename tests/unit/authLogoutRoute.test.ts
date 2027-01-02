import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.hoisted(() => vi.fn());
const destroySessionFromRequest = vi.hoisted(() => vi.fn());
const clearSessionCookie = vi.hoisted(() => vi.fn());
const clearGuestRuleClaimCookie = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured: () => true }));
vi.mock("../../lib/server/session", () => ({
  getSession,
  destroySessionFromRequest,
  clearSessionCookie,
}));
vi.mock("../../lib/server/guestRuleClaim", () => ({
  clearGuestRuleClaimCookie,
}));

import { POST } from "../../app/api/auth/logout/route";

const logOut = (shownAccount?: string) =>
  POST(
    new NextRequest("https://x.test/api/auth/logout", {
      method: "POST",
      headers: shownAccount ? { "X-Shown-Account": shownAccount } : {},
    }),
    undefined,
  );

const session = (id: string) => ({
  user: { id, email: `${id}@example.org` },
  tokenHash: "h",
});

describe("Log out applies only to the account the page shows", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSession.mockResolvedValue(null);
  });

  function expectLoggedOut() {
    expect(clearGuestRuleClaimCookie).toHaveBeenCalledTimes(1);
    expect(destroySessionFromRequest).toHaveBeenCalledTimes(1);
  }

  it("changes nothing when another account is logged in", async () => {
    getSession.mockResolvedValue(session("u2"));
    const res = await logOut("u1");

    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("other_account");
    expect(clearGuestRuleClaimCookie).not.toHaveBeenCalled();
    expect(clearSessionCookie).not.toHaveBeenCalled();
    expect(destroySessionFromRequest).not.toHaveBeenCalled();
  });

  it.each([
    ["that account is logged in", session("u1")],
    ["nobody is logged in", null],
  ])("answers ok when %s", async (_who, found) => {
    getSession.mockResolvedValue(found);
    const res = await logOut("u1");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expectLoggedOut();
  });

  it("logs out whoever is logged in when the request names no account", async () => {
    getSession.mockResolvedValue(session("u2"));
    const res = await logOut();

    expect(res.status).toBe(200);
    expectLoggedOut();
  });

  it("leaves the guest claim cookie when nobody is logged in or named", async () => {
    const res = await logOut();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(clearGuestRuleClaimCookie).not.toHaveBeenCalled();
    expect(destroySessionFromRequest).toHaveBeenCalledTimes(1);
  });

  it.each([["u1"], [undefined]])(
    "leaves neither cookie when the login cannot be looked up (named: %s)",
    async (named) => {
      getSession.mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.4"));
      const res = await logOut(named);

      expect(res.status).toBe(500);
      expect(await res.text()).not.toContain("ECONNREFUSED");
      expect(clearGuestRuleClaimCookie).toHaveBeenCalledTimes(1);
      expect(clearSessionCookie).toHaveBeenCalledTimes(1);
    },
  );
});
