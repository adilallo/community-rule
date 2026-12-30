import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionMock = vi.fn();
const claimMock = vi.fn();
const setPendingMock = vi.fn();
const listMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSession: () => getSessionMock(),
  setPendingGuestClaimHashes: (...args: unknown[]) => setPendingMock(...args),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  claimGuestRulesByHashes: (...args: unknown[]) => claimMock(...args),
  listGuestRulesByClaimHashes: (...args: unknown[]) => listMock(...args),
}));

import { GET, POST } from "../../app/api/auth/guest-claims/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionMock.mockReset();
  claimMock.mockReset();
  setPendingMock.mockReset();
  listMock.mockReset();
  isDatabaseConfiguredMock.mockReturnValue(true);
  listMock.mockResolvedValue([]);
  setPendingMock.mockResolvedValue(undefined);
});

describe("POST /api/auth/guest-claims", () => {
  it("does not attach Rules until the person chooses attach", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
      kind: "login",
      tokenHash: "th",
      pendingGuestClaimHashes: ["hash-1"],
    });
    listMock.mockResolvedValueOnce([{ id: "r1", title: "Guest Rule" }]);

    const listed = await GET(
      new NextRequest("https://x.test/api/auth/guest-claims"),
      undefined,
    );
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual({
      pendingGuestRules: [{ id: "r1", title: "Guest Rule" }],
    });
    expect(claimMock).not.toHaveBeenCalled();
  });

  it("attaches pending guest Rules and clears them", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
      kind: "login",
      tokenHash: "th",
      pendingGuestClaimHashes: ["hash-1"],
    });
    claimMock.mockResolvedValueOnce(1);

    const res = await POST(
      new NextRequest("https://x.test/api/auth/guest-claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "attach" }),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(claimMock).toHaveBeenCalledWith("u1", ["hash-1"]);
    expect(setPendingMock).toHaveBeenCalledWith("th", []);
  });

  it("declines without attaching", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u1", email: "a@b.c" },
      kind: "login",
      tokenHash: "th",
      pendingGuestClaimHashes: ["hash-1"],
    });

    const res = await POST(
      new NextRequest("https://x.test/api/auth/guest-claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "decline" }),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(claimMock).not.toHaveBeenCalled();
    expect(setPendingMock).toHaveBeenCalledWith("th", []);
  });

  it.each([
    ["another account", "u2", 409],
    ["the account that is logged in", "u1", 200],
  ])(
    "applies only to the account the page shows: %s",
    async (_name, shownAccount, status) => {
      getSessionMock.mockResolvedValue({
        user: { id: "u1", email: "a@b.c" },
        kind: "login",
        tokenHash: "th",
        pendingGuestClaimHashes: ["hash-1"],
      });
      claimMock.mockResolvedValue(1);

      const res = await POST(
        new NextRequest("https://x.test/api/auth/guest-claims", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-Shown-Account": shownAccount,
          },
          body: JSON.stringify({ action: "attach" }),
        }),
        undefined,
      );
      expect(res.status).toBe(status);
      const calls = status === 200 ? 1 : 0;
      expect(claimMock).toHaveBeenCalledTimes(calls);
      expect(setPendingMock).toHaveBeenCalledTimes(calls);
    },
  );
});
