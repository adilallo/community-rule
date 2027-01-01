import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGetMock = vi.fn();
const cookieSetMock = vi.fn();
const updateManyMock = vi.fn();
const findFirstMock = vi.fn();
const getSessionPepperMock = vi.fn();
const hashRuleClaimTokenMock = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: cookieGetMock,
    set: cookieSetMock,
  }),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      updateMany: (...args: unknown[]) => updateManyMock(...args),
      findFirst: (...args: unknown[]) => findFirstMock(...args),
    },
  },
}));

vi.mock("../../lib/server/env", () => ({
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/hash", () => ({
  hashRuleClaimToken: (...args: unknown[]) => hashRuleClaimTokenMock(...args),
}));

vi.mock("../../lib/logger", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import {
  claimGuestRulesByHashes,
  claimGuestRulesForUser,
  clearGuestRuleClaimCookie,
  findNewestGuestRule,
  issueGuestRuleClaimCookie,
  parseClaimHashList,
  snapshotGuestClaimHashesFromCookie,
} from "../../lib/server/guestRuleClaim";

beforeEach(() => {
  cookieGetMock.mockReset();
  cookieSetMock.mockReset();
  updateManyMock.mockReset();
  findFirstMock.mockReset();
  getSessionPepperMock.mockReset();
  hashRuleClaimTokenMock.mockReset();
  getSessionPepperMock.mockReturnValue("pepper");
  hashRuleClaimTokenMock.mockImplementation((token: string) => `h-${token}`);
});

describe("issueGuestRuleClaimCookie", () => {
  it("stores the token in an httpOnly cookie", async () => {
    cookieGetMock.mockReturnValue(undefined);
    await issueGuestRuleClaimCookie("token-aaaaaaaaaaaaaaaa");
    expect(cookieSetMock).toHaveBeenCalledWith(
      "cr_rule_claim",
      JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
      expect.objectContaining({
        httpOnly: true,
        path: "/",
        sameSite: "lax",
      }),
    );
  });

  it("appends without duplicating", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    await issueGuestRuleClaimCookie("token-bbbbbbbbbbbbbbbb");
    expect(cookieSetMock).toHaveBeenCalledWith(
      "cr_rule_claim",
      JSON.stringify(["token-aaaaaaaaaaaaaaaa", "token-bbbbbbbbbbbbbbbb"]),
      expect.any(Object),
    );
  });
});

describe("clearGuestRuleClaimCookie", () => {
  it("expires the claim cookie", async () => {
    await clearGuestRuleClaimCookie();
    expect(cookieSetMock).toHaveBeenCalledWith(
      "cr_rule_claim",
      "",
      expect.objectContaining({
        httpOnly: true,
        path: "/",
        maxAge: 0,
      }),
    );
  });
});

describe("claimGuestRulesForUser", () => {
  it("returns 0 when the cookie is empty", async () => {
    cookieGetMock.mockReturnValue(undefined);
    const claimed = await claimGuestRulesForUser("user-1");
    expect(claimed).toBe(0);
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("claims matching ownerless rows and clears the cookie", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    updateManyMock.mockResolvedValueOnce({ count: 1 });

    const claimed = await claimGuestRulesForUser("user-1");

    expect(claimed).toBe(1);
    expect(hashRuleClaimTokenMock).toHaveBeenCalledWith(
      "token-aaaaaaaaaaaaaaaa",
      "pepper",
    );
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { claimTokenHash: "h-token-aaaaaaaaaaaaaaaa", userId: null },
      data: { userId: "user-1", claimTokenHash: null },
    });
    expect(cookieSetMock).toHaveBeenCalledWith(
      "cr_rule_claim",
      "",
      expect.objectContaining({ maxAge: 0 }),
    );
  });

  it("snapshots cookie tokens as hashes for a login request", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    const hashes = await snapshotGuestClaimHashesFromCookie();
    expect(hashes).toEqual(["h-token-aaaaaaaaaaaaaaaa"]);
    expect(updateManyMock).not.toHaveBeenCalled();
  });
});

describe("claimGuestRulesByHashes", () => {
  it("attaches by hashes from the login request, not the current cookie", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-from-this-browser"]),
    });
    updateManyMock.mockResolvedValueOnce({ count: 1 });
    const hash = "a".repeat(64);
    const claimed = await claimGuestRulesByHashes("user-1", [hash]);
    expect(claimed).toBe(1);
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { claimTokenHash: hash, userId: null },
      data: { userId: "user-1", claimTokenHash: null },
    });
    expect(cookieSetMock).not.toHaveBeenCalled();
  });

  it("ignores values that are not claim hashes", () => {
    expect(parseClaimHashList(["nope", "a".repeat(64)])).toEqual([
      "a".repeat(64),
    ]);
  });
});

describe("claimGuestRulesForUser leftover cookie path", () => {
  it("does not attach a rule that already has an owner", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    updateManyMock.mockResolvedValueOnce({ count: 0 });

    const claimed = await claimGuestRulesForUser("user-1");

    expect(claimed).toBe(0);
    expect(cookieSetMock).toHaveBeenCalledWith(
      "cr_rule_claim",
      "",
      expect.objectContaining({ maxAge: 0 }),
    );
  });
});

describe("findNewestGuestRule", () => {
  it("asks for the Rule finished last that nobody has and that is no older than 30 days", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-31T12:00:00Z") });
    try {
      findFirstMock.mockResolvedValueOnce({ id: "r1", title: "Oak Street" });
      const hash = "a".repeat(64);
      await expect(findNewestGuestRule([hash, "nope"])).resolves.toEqual({
        id: "r1",
        title: "Oak Street",
      });
      expect(findFirstMock).toHaveBeenCalledWith({
        where: {
          claimTokenHash: { in: [hash] },
          userId: null,
          deletingSince: null,
          createdAt: { gt: new Date("2027-01-01T12:00:00Z") },
        },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("asks nothing without a hash", async () => {
    await expect(findNewestGuestRule(["nope"])).resolves.toBeNull();
    expect(findFirstMock).not.toHaveBeenCalled();
  });
});
