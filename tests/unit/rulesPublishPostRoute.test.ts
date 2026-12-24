import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUserMock = vi.fn();
const transactionMock = vi.fn();
const publishedRuleCreateMock = vi.fn();
const publishedRuleDeleteMock = vi.fn();
const sendInviteMock = vi.fn();
const rateLimitKeyMock = vi.fn(
  (
    _key: string,
    _minIntervalMs: number,
  ): { ok: true } | { ok: false; retryAfterMs: number } => ({ ok: true }),
);
const rateLimitHitsMock = vi.fn(
  (
    _key: string,
    _maxHits: number,
    _windowMs: number,
  ): { ok: true } | { ok: false; retryAfterMs: number } => ({ ok: true }),
);
const anonymousPublishBrowserIdMock = vi.fn(async () => "browser-1");
const issueGuestRuleClaimCookieMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "test-pepper",
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (key: string, minIntervalMs: number) =>
    rateLimitKeyMock(key, minIntervalMs),
  rateLimitHits: (key: string, maxHits: number, windowMs: number) =>
    rateLimitHitsMock(key, maxHits, windowMs),
  rateLimitHitsConsume: () => ({ ok: true as const }),
}));

vi.mock("../../lib/server/anonymousPublish", () => ({
  anonymousPublishBrowserId: () => anonymousPublishBrowserIdMock(),
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
}));

vi.mock("../../lib/server/hash", () => ({
  newSessionToken: () => "x".repeat(32),
  hashSessionToken: (t: string) => `hashed-${t}`,
  hashRuleClaimToken: (t: string) => `claim-${t}`,
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  issueGuestRuleClaimCookie: (...args: unknown[]) =>
    issueGuestRuleClaimCookieMock(...args),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToRule: vi.fn().mockResolvedValue(undefined),
}));

const deleteRuleDraftForUserMock = vi.fn();
vi.mock("../../lib/server/ruleDrafts", () => ({
  deleteRuleDraftForUser: (...args: unknown[]) =>
    deleteRuleDraftForUserMock(...args),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (fn: (tx: unknown) => Promise<unknown>) =>
      transactionMock(fn),
    publishedRule: {
      create: (...args: unknown[]) => publishedRuleCreateMock(...args),
      delete: (...args: unknown[]) => publishedRuleDeleteMock(...args),
      count: vi.fn().mockResolvedValue(0),
    },
    ruleStakeholder: {
      create: vi.fn().mockResolvedValue({}),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

import { POST } from "../../app/api/rules/route";

beforeEach(() => {
  getSessionUserMock.mockReset();
  transactionMock.mockReset();
  publishedRuleCreateMock.mockReset();
  publishedRuleDeleteMock.mockReset();
  sendInviteMock.mockReset();
  rateLimitKeyMock.mockReset();
  rateLimitHitsMock.mockReset();
  anonymousPublishBrowserIdMock.mockReset();
  issueGuestRuleClaimCookieMock.mockReset();
  deleteRuleDraftForUserMock.mockReset();
  deleteRuleDraftForUserMock.mockResolvedValue(undefined);
  rateLimitKeyMock.mockReturnValue({ ok: true as const });
  rateLimitHitsMock.mockReturnValue({ ok: true as const });
  anonymousPublishBrowserIdMock.mockResolvedValue("browser-1");
  getSessionUserMock.mockResolvedValue({
    id: "user-1",
    email: "owner@example.com",
  });
});

describe("POST /api/rules", () => {
  it("creates rule without transaction when there are no stakeholder emails", async () => {
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-solo",
      title: "T",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: {},
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(transactionMock).not.toHaveBeenCalled();
    expect(publishedRuleCreateMock).toHaveBeenCalledTimes(1);
    expect(
      (
        publishedRuleCreateMock.mock.calls[0]?.[0] as {
          data: { claimTokenHash?: unknown };
        }
      ).data.claimTokenHash,
    ).toBeUndefined();
    expect(issueGuestRuleClaimCookieMock).not.toHaveBeenCalled();
    expect(sendInviteMock).not.toHaveBeenCalled();
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith("user-1");
  });

  it("retries draft deletion after publish and still returns the rule", async () => {
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-solo",
      title: "T",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    deleteRuleDraftForUserMock
      .mockRejectedValueOnce(new Error("draft delete failed"))
      .mockResolvedValueOnce(undefined);

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: {},
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledTimes(2);
  });

  it("publishes when draft deletion keeps failing", async () => {
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-solo",
      title: "T",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    deleteRuleDraftForUserMock.mockRejectedValue(
      new Error("draft delete failed"),
    );

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: {},
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledTimes(3);
  });

  it("stores place and group type from the published document", async () => {
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-counts",
      title: "T",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          summary: null,
          document: {
            orgType: "mutualAid",
            communityLocation: "Boulder",
          },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(publishedRuleCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orgType: "mutualAid",
          communityLocation: "Boulder",
        }),
      }),
    );
    expect(publishedRuleCreateMock.mock.calls[0][0].data).not.toHaveProperty(
      "uneditedCopy",
    );
  });

  it("uses a transaction and sends stakeholder invites", async () => {
    const created = {
      id: "rule-new",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    transactionMock.mockImplementation(
      async (fn: (tx: { publishedRule: { create: typeof vi.fn }; ruleStakeholder: { create: typeof vi.fn } }) => Promise<unknown>) => {
        const tx = {
          publishedRule: {
            create: vi.fn().mockResolvedValue(created),
          },
          ruleStakeholder: {
            create: vi.fn().mockResolvedValue({}),
          },
        };
        return fn(tx);
      },
    );
    sendInviteMock.mockResolvedValue(undefined);

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          stakeholderEmails: ["stakeholder@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(transactionMock).toHaveBeenCalledTimes(1);
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
    expect(sendInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "stakeholder@example.com",
        communityName: "Published title",
        verifyUrl: expect.stringContaining(
          "/api/invites/rule-stakeholder/verify?token=",
        ),
      }),
    );
    expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith("user-1");
  });

  it("rolls back publish when mail fails", async () => {
    const created = {
      id: "rule-new",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    transactionMock.mockImplementation(
      async (fn: (tx: { publishedRule: { create: typeof vi.fn }; ruleStakeholder: { create: typeof vi.fn } }) => Promise<unknown>) => {
        const tx = {
          publishedRule: {
            create: vi.fn().mockResolvedValue(created),
          },
          ruleStakeholder: {
            create: vi.fn().mockResolvedValue({}),
          },
        };
        return fn(tx);
      },
    );
    sendInviteMock.mockRejectedValueOnce(new Error("smtp down"));
    publishedRuleDeleteMock.mockResolvedValueOnce({});

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          stakeholderEmails: ["stakeholder@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(502);
    expect(publishedRuleDeleteMock).toHaveBeenCalledWith({
      where: { id: "rule-new" },
    });
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });

  it("keeps the rule when a later invite send fails after one succeeded", async () => {
    const created = {
      id: "rule-partial",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    transactionMock.mockImplementation(
      async (fn: (tx: { publishedRule: { create: typeof vi.fn }; ruleStakeholder: { create: typeof vi.fn } }) => Promise<unknown>) => {
        const tx = {
          publishedRule: {
            create: vi.fn().mockResolvedValue(created),
          },
          ruleStakeholder: {
            create: vi.fn().mockResolvedValue({}),
          },
        };
        return fn(tx);
      },
    );
    sendInviteMock
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("smtp down"));

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          stakeholderEmails: ["first@example.com", "second@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(sendInviteMock).toHaveBeenCalledTimes(2);
    expect(publishedRuleDeleteMock).not.toHaveBeenCalled();
    const body = (await res.json()) as {
      rule: { id: string };
      failedEmails?: string[];
    };
    expect(body.rule.id).toBe("rule-partial");
    expect(body.failedEmails).toEqual(["second@example.com"]);
  });

  it("creates an unlisted rule when there is no session", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-guest",
      title: "Guest rule",
      summary: null,
      createdAt: new Date("2026-01-03T00:00:00.000Z"),
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          title: "Guest rule",
          summary: null,
          document: {},
          stakeholderEmails: ["invitee@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(rateLimitKeyMock).toHaveBeenCalledWith(
      "publish-anonymous-browser:browser-1",
      60_000,
    );
    expect(rateLimitHitsMock).toHaveBeenCalledWith(
      "publish-anonymous-ip:203.0.113.10",
      8,
      60_000,
    );
    expect(publishedRuleCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: null,
        title: "Guest rule",
        claimTokenHash: `claim-${"x".repeat(32)}`,
      }),
    });
    expect(publishedRuleCreateMock.mock.calls[0]?.[0]?.data).not.toHaveProperty(
      "visibility",
    );
    expect(issueGuestRuleClaimCookieMock).toHaveBeenCalledWith("x".repeat(32));
    expect(transactionMock).not.toHaveBeenCalled();
    expect(sendInviteMock).not.toHaveBeenCalled();
    const body = (await res.json()) as { rule: { id: string } };
    expect(body.rule.id).toBe("rule-guest");
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });

  it("rate-limits anonymous publish per browser", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    rateLimitKeyMock.mockReturnValueOnce({
      ok: false as const,
      retryAfterMs: 12_000,
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Guest rule",
          summary: null,
          document: {},
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(429);
    expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    expect(issueGuestRuleClaimCookieMock).not.toHaveBeenCalled();
    expect(rateLimitHitsMock).toHaveBeenCalled();
  });

  it("rate-limits anonymous publish per IP after the network allowance", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    rateLimitHitsMock.mockReturnValueOnce({
      ok: false as const,
      retryAfterMs: 12_000,
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          title: "Guest rule",
          summary: null,
          document: {},
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(429);
    expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    expect(rateLimitKeyMock).not.toHaveBeenCalled();
  });

  it("lets five browsers on one network each finish a Rule", async () => {
    for (let i = 0; i < 5; i += 1) {
      getSessionUserMock.mockResolvedValueOnce(null);
      anonymousPublishBrowserIdMock.mockResolvedValueOnce(`browser-${i}`);
      publishedRuleCreateMock.mockResolvedValueOnce({
        id: `rule-guest-${i}`,
        title: "Guest rule",
        summary: null,
        createdAt: new Date("2026-01-03T00:00:00.000Z"),
      });

      const res = await POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "203.0.113.10",
          },
          body: JSON.stringify({
            title: "Guest rule",
            summary: null,
            document: {},
          }),
        }),
        undefined,
      );
      expect(res.status).toBe(200);
    }
    expect(publishedRuleCreateMock).toHaveBeenCalledTimes(5);
    expect(rateLimitHitsMock).toHaveBeenCalledTimes(5);
  });
});
