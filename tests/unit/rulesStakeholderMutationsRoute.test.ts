import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirstRuleMock = vi.fn();
const publishedRuleUpdateMock = vi.fn();
const findFirstStakeholderMock = vi.fn();
const countMock = vi.fn();
const lockedRuleMock = vi.fn();
const updateManyMock = vi.fn();
const deleteManyMock = vi.fn();
const createInviteMock = vi.fn();
const getSessionUserMock = vi.fn();
const getSessionPepperMock = vi.fn();
const sendInviteEmailMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getRuleAdminEmails: () => [],
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (change: (_tx: object) => Promise<unknown>) =>
      change({
        $queryRaw: async () => [lockedRuleMock()],
        publishedRule: {
          update: (...args: unknown[]) => publishedRuleUpdateMock(...args),
        },
        ruleStakeholder: {
          updateMany: (...args: unknown[]) => updateManyMock(...args),
          deleteMany: (...args: unknown[]) => deleteManyMock(...args),
        },
      }),
    publishedRule: {
      findFirst: (...args: unknown[]) => findFirstRuleMock(...args),
    },
    ruleStakeholder: {
      findFirst: (...args: unknown[]) => findFirstStakeholderMock(...args),
      findUnique: async () => ({
        rule: {
          agreementRecordedAt: null,
          agreementDate: null,
          agreementChanged: false,
        },
      }),
      count: (...args: unknown[]) => countMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/ruleStakeholderInviteOps", () => ({
  createRuleStakeholderInviteAndSendMail: (...args: unknown[]) =>
    createInviteMock(...args),
  stakeholderInviteVerifyUrl: (origin: string, token: string) =>
    `${origin}/api/invites/rule-stakeholder/verify?token=${encodeURIComponent(token)}`,
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: (token: string) => `hash-${token}`,
  newSessionToken: () => "invite-token",
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteEmailMock(...args),
}));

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
const rateLimitHitsConsumeMock = vi.fn((..._args: unknown[]) => ({
  ok: true as const,
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (key: string, minIntervalMs: number) =>
    rateLimitKeyMock(key, minIntervalMs),
  rateLimitHits: (key: string, maxHits: number, windowMs: number) =>
    rateLimitHitsMock(key, maxHits, windowMs),
  rateLimitHitsConsume: (...args: unknown[]) =>
    rateLimitHitsConsumeMock(...args),
}));

import { DELETE } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { POST as POST_RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";
import { POST } from "../../app/api/rules/[id]/stakeholders/route";

const owner = { id: "owner-1", email: "owner@example.com" };
const routeCtx = { params: Promise.resolve({ id: "rule-1" }) };
const memberCtx = {
  params: Promise.resolve({ id: "rule-1", stakeholderId: "st-1" }),
};

beforeEach(() => {
  findFirstRuleMock.mockReset();
  publishedRuleUpdateMock.mockReset();
  findFirstStakeholderMock.mockReset();
  countMock.mockReset();
  lockedRuleMock.mockReset();
  lockedRuleMock.mockReturnValue({ userId: owner.id, deletingSince: null });
  updateManyMock.mockReset();
  deleteManyMock.mockReset();
  createInviteMock.mockReset();
  getSessionUserMock.mockReset();
  getSessionPepperMock.mockReset();
  sendInviteEmailMock.mockReset();
  getSessionUserMock.mockResolvedValue(owner);
  getSessionPepperMock.mockReturnValue("pepper");
  findFirstRuleMock.mockResolvedValue({ id: "rule-1", title: "My rule" });
  createInviteMock.mockResolvedValue({ ok: true });
  sendInviteEmailMock.mockResolvedValue(undefined);
  updateManyMock.mockResolvedValue({ count: 1 });
  deleteManyMock.mockResolvedValue({ count: 1 });
  countMock.mockResolvedValue(0);
  rateLimitKeyMock.mockReset();
  rateLimitKeyMock.mockReturnValue({ ok: true });
  rateLimitHitsMock.mockReset();
  rateLimitHitsMock.mockReturnValue({ ok: true });
  rateLimitHitsConsumeMock.mockClear();
});

describe("POST /api/rules/[id]/stakeholders", () => {
  it("returns 401 when unauthenticated", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "inv@example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(401);
  });

  it("returns 400 when inviting the owner email", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "Owner@Example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("validation_error");
  });

  it("creates an invite and returns 201", async () => {
    findFirstStakeholderMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "st-new",
        email: "inv@example.com",
        invitedAt: new Date("2026-01-01T00:00:00Z"),
      });
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "inv@example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(201);
    expect(createInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "inv@example.com",
        ruleTitle: "My rule",
        inviterEmail: owner.email,
      }),
    );
    const body = (await res.json()) as {
      stakeholder: { email: string; status: string };
    };
    expect(body.stakeholder.email).toBe("inv@example.com");
    expect(body.stakeholder.status).toBe("pending");
    expect(rateLimitHitsMock).toHaveBeenCalledWith(
      "rule-stakeholders-add:owner-1",
      60,
      60_000,
    );
  });

  const invite = (body: unknown) =>
    POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );

  it("hands the message to the mail", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "st-new",
      email: "inv@example.com",
      invitedAt: new Date("2026-01-01T00:00:00Z"),
    });
    const res = await invite({
      email: "inv@example.com",
      message: " We meet Sunday.\r\nBring a chair. ",
    });
    expect(res.status).toBe(201);
    expect(createInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: "We meet Sunday.\nBring a chair." }),
    );
    expect(await res.text()).not.toContain("Sunday");
  });

  it("refuses a message over 500 characters and invites nobody", async () => {
    const res = await invite({
      email: "inv@example.com",
      message: "a".repeat(501),
    });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain(
      "The message can have 500 characters at most.",
    );
    expect(createInviteMock).not.toHaveBeenCalled();
    expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
  });

  it("refuses the 301st reader with the organizer message", async () => {
    countMock.mockResolvedValueOnce(300);
    findFirstStakeholderMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "301@example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toContain("You can invite up to 300 people");
    expect(body.error.message).toContain("Ask an organizer");
    expect(createInviteMock).not.toHaveBeenCalled();
  });

  it("returns 429 after too many invites in a minute, without using up the day's allowance", async () => {
    rateLimitHitsMock.mockReturnValueOnce({
      ok: false as const,
      retryAfterMs: 12_000,
    });
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "two@example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(429);
    expect(createInviteMock).not.toHaveBeenCalled();
    expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
    const body = (await res.json()) as {
      error: { code: string };
      details?: { retryAfterMs: number };
    };
    expect(body.error.code).toBe("rate_limited");
    expect(body.details?.retryAfterMs).toBe(12_000);
  });
});

describe("adding someone who already has a row", () => {
  const add = () =>
    POST(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders", {
        method: "POST",
        body: JSON.stringify({ email: "inv@example.com" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
  const row = {
    id: "st-1",
    email: "inv@example.com",
    userId: null,
    acceptedAt: null,
  };

  it.each([
    ["was mailed", { sendingAt: null }],
    ["is being mailed", { sendingAt: new Date() }],
    [
      "has an account on the row",
      { userId: "u1", sendingAt: new Date(Date.now() - 10 * 60_000) },
    ],
  ])("refuses when the person %s", async (_state, state) => {
    findFirstStakeholderMock.mockResolvedValueOnce({ ...row, ...state });

    expect((await add()).status).toBe(409);
    expect(createInviteMock).not.toHaveBeenCalled();
  });

  it("replaces a row whose sending stopped, without counting it as a reader", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      ...row,
      sendingAt: new Date(Date.now() - 10 * 60_000),
    });

    expect((await add()).status).toBe(201);
    expect(countMock).toHaveBeenCalledWith({
      where: { ruleId: "rule-1", id: { not: "st-1" } },
    });
    expect(createInviteMock).toHaveBeenCalledTimes(1);
    expect(createInviteMock).toHaveBeenCalledWith(
      expect.objectContaining({ replacesUnsentId: "st-1" }),
    );
  });

  it("refuses when another request added the person first", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce(null);
    createInviteMock.mockResolvedValueOnce({ ok: false, reason: "taken" });

    expect((await add()).status).toBe(409);
  });

  it("says the Rule is gone when it was deleted in between", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce(null);
    createInviteMock.mockResolvedValueOnce({ ok: false, reason: "ruleGone" });

    expect((await add()).status).toBe(404);
  });
});

describe("DELETE /api/rules/[id]/stakeholders/[stakeholderId]", () => {
  it("returns 403 when the rule belongs to another user", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      rule: {
        userId: "other-user",
        claimTokenHash: null,
        visibility: "public_and_featured",
        stakeholders: [],
      },
    });
    const res = await DELETE(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1",
        { method: "DELETE" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(403);
    expect(deleteManyMock).not.toHaveBeenCalled();
  });

  it("deletes the stakeholder for the rule owner", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      rule: { userId: owner.id },
    });
    const res = await DELETE(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1",
        { method: "DELETE" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(deleteManyMock).toHaveBeenCalledWith({ where: { id: "st-1" } });
    expect(publishedRuleUpdateMock).toHaveBeenCalledWith({
      where: { id: "rule-1" },
      data: { exportTokenVersion: { increment: 1 } },
    });
  });
});

describe.each([
  ["being deleted", { userId: null, deletingSince: new Date() }],
  ["somebody else's", { userId: "other-user", deletingSince: null }],
])("a Rule that is %s by the time of the change", (_state, lockedRule) => {
  beforeEach(() => {
    lockedRuleMock.mockReturnValue(lockedRule);
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      email: "inv@example.com",
      inviteTokenHash: "old-hash",
      acceptedAt: null,
      sendingAt: null,
      rule: { userId: owner.id, title: "My rule" },
    });
  });

  it("keeps the person when the owner removes them", async () => {
    const res = await DELETE(
      new NextRequest("https://x.test/api/rules/rule-1/stakeholders/st-1", {
        method: "DELETE",
      }),
      memberCtx,
    );
    expect(res.status).toBe(404);
    expect(deleteManyMock).not.toHaveBeenCalled();
    expect(publishedRuleUpdateMock).not.toHaveBeenCalled();
  });

  it("sends no invitation again", async () => {
    const res = await POST_RESEND(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1/resend",
        { method: "POST" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(404);
    expect(updateManyMock).not.toHaveBeenCalled();
    expect(sendInviteEmailMock).not.toHaveBeenCalled();
  });
});

describe("POST /api/rules/[id]/stakeholders/[stakeholderId]/resend", () => {
  it.each([
    ["was already accepted", new Date("2026-01-03T00:00:00Z")],
    ["has an account and a new link", null],
  ])("returns 400 when the invite %s", async (_state, acceptedAt) => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      email: "inv@example.com",
      userId: "u1",
      inviteTokenHash: "kept-after-accept",
      inviteExpiresAt: null,
      acceptedAt,
      rule: { userId: owner.id, title: "My rule" },
    });
    const res = await POST_RESEND(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1/resend",
        { method: "POST" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("validation_error");
    expect(updateManyMock).not.toHaveBeenCalled();
    expect(sendInviteEmailMock).not.toHaveBeenCalled();
  });

  it("rotates the token and sends a new invite email", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      email: "inv@example.com",
      inviteTokenHash: "old-hash",
      inviteExpiresAt: new Date("2026-01-01T00:00:00Z"),
      acceptedAt: null,
      rule: { userId: owner.id, title: "My rule" },
    });
    const res = await POST_RESEND(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1/resend",
        { method: "POST" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(updateManyMock).toHaveBeenNthCalledWith(1, {
      where: expect.objectContaining({
        id: "st-1",
        userId: null,
        acceptedAt: null,
      }),
      data: expect.objectContaining({
        inviteTokenHash: "hash-invite-token",
        invitedAt: expect.any(Date),
        sendingAt: expect.any(Date),
      }),
    });
    expect(updateManyMock).toHaveBeenLastCalledWith({
      where: { id: "st-1", sendingAt: { not: null } },
      data: { sendingAt: null },
    });
    expect(sendInviteEmailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "inv@example.com",
        communityName: "My rule",
        inviterEmail: owner.email,
        verifyUrl: expect.stringContaining(
          "/api/invites/rule-stakeholder/verify?token=",
        ),
      }),
    );
  });

  it("sends nothing while the first invitation is still going out", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      email: "inv@example.com",
      acceptedAt: null,
      sendingAt: new Date(),
      rule: { userId: owner.id, title: "My rule" },
    });
    const res = await POST_RESEND(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1/resend",
        { method: "POST" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(409);
    expect(updateManyMock).not.toHaveBeenCalled();
    expect(sendInviteEmailMock).not.toHaveBeenCalled();
    expect(rateLimitKeyMock).not.toHaveBeenCalled();
  });

  it("keeps the first link when the new mail could not be sent", async () => {
    const before = {
      inviteTokenHash: "old-hash",
      inviteExpiresAt: new Date("2026-01-08T00:00:00Z"),
      invitedAt: new Date("2026-01-01T00:00:00Z"),
      sendingAt: null,
    };
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      email: "inv@example.com",
      acceptedAt: null,
      ...before,
      rule: { userId: owner.id, title: "My rule" },
    });
    sendInviteEmailMock.mockRejectedValueOnce(new Error("smtp down"));

    const res = await POST_RESEND(
      new NextRequest(
        "https://x.test/api/rules/rule-1/stakeholders/st-1/resend",
        { method: "POST" },
      ),
      memberCtx,
    );
    expect(res.status).toBe(502);
    expect(updateManyMock).toHaveBeenLastCalledWith({
      where: { id: "st-1", inviteTokenHash: "hash-invite-token" },
      data: before,
    });
  });
});
