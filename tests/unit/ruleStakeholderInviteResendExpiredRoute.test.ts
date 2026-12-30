import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const lockedRuleMock = vi.fn();
const waitingCountMock = vi.fn();
const deletedCountMock = vi.fn();
const sendInviteMock = vi.fn();
const getSessionPepperMock = vi.fn(() => "pepper");
const rateLimitKeyMock = vi.fn(
  (
    _key: string,
    _minIntervalMs: number,
  ): { ok: true } | { ok: false; retryAfterMs: number } => ({ ok: true }),
);

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (change: (_tx: object) => Promise<unknown>) =>
      change({
        $queryRaw: async () => [lockedRuleMock()],
        ruleStakeholder: {
          updateMany: (...args: unknown[]) => updateMock(...args),
        },
      }),
    ruleStakeholder: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      count: (...args: unknown[]) => waitingCountMock(...args),
    },
    deletedRuleInvite: {
      count: (...args: unknown[]) => deletedCountMock(...args),
    },
  },
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: (token: string) => `hash-${token}`,
  newSessionToken: () => "new-token",
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (key: string, minIntervalMs: number) =>
    rateLimitKeyMock(key, minIntervalMs),
}));

import { POST } from "../../app/api/invites/rule-stakeholder/resend/route";

beforeEach(() => {
  findUniqueMock.mockReset();
  // The second read, right before the mail.
  findUniqueMock.mockResolvedValue({
    rule: {
      agreementRecordedAt: null,
      agreementDate: null,
      agreementChanged: false,
    },
  });
  updateMock.mockReset();
  sendInviteMock.mockReset();
  getSessionPepperMock.mockReset();
  rateLimitKeyMock.mockReset();
  getSessionPepperMock.mockReturnValue("pepper");
  rateLimitKeyMock.mockReturnValue({ ok: true as const });
  updateMock.mockResolvedValue({ count: 1 });
  waitingCountMock.mockReset();
  waitingCountMock.mockResolvedValue(0);
  deletedCountMock.mockReset();
  deletedCountMock.mockResolvedValue(0);
  lockedRuleMock.mockReset();
  lockedRuleMock.mockReturnValue({ userId: "owner-1", deletingSince: null });
  sendInviteMock.mockResolvedValue(undefined);
});

describe("POST /api/invites/rule-stakeholder/resend", () => {
  it("returns ok without sending when the token does not match", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendInviteMock).not.toHaveBeenCalled();
  });

  it("says that the Rule was deleted when the token is one of its invitations", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    deletedCountMock.mockResolvedValue(1);
    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "anyone@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, ruleDeleted: true });
    expect(deletedCountMock).toHaveBeenCalledWith({
      where: {
        tokenHash: `hash-${"a".repeat(12)}`,
        deletedAt: { gte: expect.any(Date) },
      },
    });
    expect(sendInviteMock).not.toHaveBeenCalled();
  });

  it("rotates the token and sends mail after the original link was used", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: null,
      acceptedAt: new Date(),
      invitedBy: { email: "owner@example.com" },
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: { email: "owner@example.com" },
      },
    });

    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith({
      where: {
        id: "st-1",
        inviteTokenHash: "hash-old",
        OR: [
          { user: { email: "inv@example.com" } },
          { userId: null, email: "inv@example.com" },
        ],
      },
      data: {
        inviteTokenHash: "hash-new-token",
        inviteExpiresAt: expect.any(Date),
        acceptedAt: null,
        sendingAt: null,
      },
    });
    expect(sendInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "inv@example.com",
      }),
    );
  });

  it("rotates the token and sends mail when email matches", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: new Date(Date.now() - 60_000),
      invitedBy: { email: "owner@example.com" },
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: { email: "owner@example.com" },
      },
    });

    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(updateMock).toHaveBeenCalled();
    expect(sendInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "inv@example.com",
        communityName: "Juniper Street Food Share",
        inviterEmail: "owner@example.com",
      }),
    );
    expect(sendInviteMock.mock.calls[0]?.[0].message).toBeUndefined();
  });

  it("mails what the Rule's record says after the new link is stored", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: new Date(Date.now() - 60_000),
      invitedBy: { email: "owner@example.com" },
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: { email: "owner@example.com" },
      },
    });
    updateMock.mockImplementationOnce(async () => {
      findUniqueMock.mockResolvedValue({
        rule: {
          agreementRecordedAt: new Date("2027-04-26T00:00:00Z"),
          agreementDate: "25 April 2027",
          agreementChanged: true,
        },
      });
      return { count: 1 };
    });

    await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );

    expect(sendInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        agreement: { recorded: true, date: "25 April 2027", changed: true },
      }),
    );
  });

  it("sends nothing to someone taken off the list in the meantime", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: new Date(Date.now() - 60_000),
      invitedBy: { email: "owner@example.com" },
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: { email: "owner@example.com" },
      },
    });
    updateMock.mockImplementationOnce(async () => {
      findUniqueMock.mockResolvedValue(null);
      return { count: 1 };
    });

    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(sendInviteMock).not.toHaveBeenCalled();
  });

  it("restores acceptedAt when sending the new link fails", async () => {
    const acceptedAt = new Date("2026-01-03T00:00:00Z");
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: null,
      acceptedAt,
      invitedBy: { email: "owner@example.com" },
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: { email: "owner@example.com" },
      },
    });
    sendInviteMock.mockRejectedValueOnce(new Error("smtp"));

    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );

    expect(res.status).toBe(502);
    expect(updateMock).toHaveBeenNthCalledWith(2, {
      where: { id: "st-1", inviteTokenHash: "hash-new-token" },
      data: {
        inviteTokenHash: "hash-old",
        inviteExpiresAt: null,
        acceptedAt,
      },
    });
  });

  it.each(["inv@example.com", "anyone@example.com"])(
    "says so and sends nothing once the Rule is being deleted, asked for %s",
    async (email) => {
      findUniqueMock.mockResolvedValueOnce({
        id: "st-1",
        ruleId: "rule-1",
        email: "inv@example.com",
        inviteTokenHash: "hash-old",
        inviteExpiresAt: null,
        acceptedAt: null,
        invitedBy: { email: "owner@example.com" },
        rule: {
          title: "Juniper Street Food Share",
          summary: null,
          document: {},
          user: { email: "owner@example.com" },
        },
      });
      lockedRuleMock.mockReturnValue({
        userId: null,
        deletingSince: new Date(),
      });
      waitingCountMock.mockResolvedValue(1);

      const res = await POST(
        new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
          method: "POST",
          body: JSON.stringify({
            token: "a".repeat(12),
            email,
          }),
          headers: { "content-type": "application/json" },
        }),
        undefined,
      );

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, ruleDeleted: true });
      expect(updateMock).not.toHaveBeenCalled();
      expect(sendInviteMock).not.toHaveBeenCalled();
    },
  );

  it("sends nothing and keeps the old link when nobody is left to name as the inviter", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "st-1",
      ruleId: "rule-1",
      email: "inv@example.com",
      inviteTokenHash: "hash-old",
      inviteExpiresAt: new Date(Date.now() - 60_000),
      invitedBy: null,
      rule: {
        title: "Juniper Street Food Share",
        summary: null,
        document: {},
        user: null,
      },
    });

    const res = await POST(
      new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
        method: "POST",
        body: JSON.stringify({
          token: "a".repeat(12),
          email: "inv@example.com",
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(sendInviteMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it.each([
    ["inv@example.com", "inv@example.com", 1],
    ["new@example.com", "inv@example.com", 0],
    ["new@example.com", "new@example.com", 0],
  ])(
    "matches the account's address %s, asked for %s",
    async (accountEmail, email, mails) => {
      findUniqueMock.mockResolvedValueOnce({
        id: "st-1",
        ruleId: "rule-1",
        email: "inv@example.com",
        inviteTokenHash: "hash-old",
        inviteExpiresAt: null,
        acceptedAt: new Date(),
        user: { email: accountEmail },
        invitedBy: { email: "owner@example.com" },
        rule: {
          title: "Juniper Street Food Share",
          summary: null,
          document: {},
          user: { email: "owner@example.com" },
        },
      });

      const res = await POST(
        new NextRequest("https://x.test/api/invites/rule-stakeholder/resend", {
          method: "POST",
          body: JSON.stringify({ token: "a".repeat(12), email }),
          headers: { "content-type": "application/json" },
        }),
        undefined,
      );

      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(updateMock).toHaveBeenCalledTimes(mails);
      expect(sendInviteMock).toHaveBeenCalledTimes(mails);
    },
  );
});
