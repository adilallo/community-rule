import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGetMock = vi.fn();
const cookieSetMock = vi.fn();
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

import {
  clearGuestRuleClaimCookie,
  findNewestGuestRule,
  issueGuestRuleClaimCookie,
  parseClaimHashList,
  readGuestClaimHashesFromCookie,
  snapshotGuestClaimHashesFromCookie,
} from "../../lib/server/guestRuleClaim";

beforeEach(() => {
  cookieGetMock.mockReset();
  cookieSetMock.mockReset();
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

describe("the Rules of this browser as hashes", () => {
  it("come from the cookie", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    const hashes = ["h-token-aaaaaaaaaaaaaaaa"];
    await expect(readGuestClaimHashesFromCookie()).resolves.toEqual(hashes);
    await expect(snapshotGuestClaimHashesFromCookie()).resolves.toEqual(hashes);
    expect(hashRuleClaimTokenMock).toHaveBeenCalledWith(
      "token-aaaaaaaaaaaaaaaa",
      "pepper",
    );
    expect(cookieSetMock).not.toHaveBeenCalled();
  });

  it("throw when they cannot be told, and a login link goes without them", async () => {
    cookieGetMock.mockReturnValue({
      value: JSON.stringify(["token-aaaaaaaaaaaaaaaa"]),
    });
    getSessionPepperMock.mockImplementation(() => {
      throw new Error("no pepper");
    });
    await expect(readGuestClaimHashesFromCookie()).rejects.toThrow("no pepper");
    await expect(snapshotGuestClaimHashesFromCookie()).resolves.toEqual([]);
  });
});

describe("parseClaimHashList", () => {
  const hashes = (count: number) =>
    Array.from({ length: count }, (_, n) => String(n).padStart(64, "0"));

  it("ignores values that are not claim hashes", () => {
    expect(parseClaimHashList(["nope", "a".repeat(64)])).toEqual([
      "a".repeat(64),
    ]);
  });

  it("holds a full cookie twice", async () => {
    expect(parseClaimHashList(hashes(16))).toEqual(hashes(16));
    expect(parseClaimHashList(hashes(17))).toEqual(hashes(17).slice(1));
  });

  it("leaves the cookie at eight", async () => {
    cookieGetMock.mockReturnValue({ value: JSON.stringify(hashes(9)) });
    await expect(readGuestClaimHashesFromCookie()).resolves.toHaveLength(8);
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
