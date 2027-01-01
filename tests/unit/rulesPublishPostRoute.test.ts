import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUserMock = vi.fn();
const transactionMock = vi.fn();
const publishedRuleCreateMock = vi.fn();
const publishedRuleDeleteMock = vi.fn();
const publishedRuleFindManyMock = vi.fn();
const publishedRuleCountMock = vi.fn();
const publishedRuleUpdateManyMock = vi.fn();
const publishedRuleFindUniqueMock = vi.fn();
const publishedRuleFindUniqueOrThrowMock = vi.fn();
const stakeholderCountMock = vi.fn();
const stakeholderCreateMock = vi.fn();
const stakeholderUpdateManyMock = vi.fn();
const stakeholderDeleteManyMock = vi.fn();
const sendInviteMock = vi.fn();
const rateLimitHitsConsumeMock = vi.fn();
const rateLimitCoolingDownMock = vi.fn();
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
const uploadFindUniqueMock = vi.fn();
const uploadFindManyMock = vi.fn();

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
  rateLimitHitsConsume: (...args: unknown[]) =>
    rateLimitHitsConsumeMock(...args),
  rateLimitHitsCheck: () => ({ ok: true as const }),
  rateLimitCoolingDown: (...args: unknown[]) =>
    rateLimitCoolingDownMock(...args),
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
  ruleClaimTokenForFinish: (id: string) => `finish-${id}`,
  ruleIdForFinish: (id: string) => `rule-of-${id}`,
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
    $executeRaw: (...args: unknown[]) => lockMock(...args),
    $transaction: (...args: unknown[]) => transactionMock(...args),
    publishedRule: {
      create: (...args: unknown[]) => publishedRuleCreateMock(...args),
      delete: (...args: unknown[]) => publishedRuleDeleteMock(...args),
      findMany: (...args: unknown[]) => publishedRuleFindManyMock(...args),
      count: (...args: unknown[]) => publishedRuleCountMock(...args),
    },
    ruleStakeholder: {
      count: (...args: unknown[]) => stakeholderCountMock(...args),
      findUnique: async () => ({
        rule: {
          agreementRecordedAt: null,
          agreementDate: null,
          agreementChanged: false,
        },
      }),
    },
    upload: {
      findUnique: (...args: unknown[]) => uploadFindUniqueMock(...args),
      findMany: (...args: unknown[]) => uploadFindManyMock(...args),
    },
  },
}));

import { POST } from "../../app/api/rules/route";

const lockMock = vi.fn();
/** What the route sees inside its transaction. */
const tx = {
  $executeRaw: lockMock,
  $queryRaw: async () => [{ userId: "user-1", deletingSince: null }],
  publishedRule: {
    create: publishedRuleCreateMock,
    findMany: publishedRuleFindManyMock,
    updateMany: publishedRuleUpdateManyMock,
    findUnique: publishedRuleFindUniqueMock,
    findUniqueOrThrow: publishedRuleFindUniqueOrThrowMock,
  },
  ruleStakeholder: {
    create: stakeholderCreateMock,
    updateMany: stakeholderUpdateManyMock,
    deleteMany: stakeholderDeleteManyMock,
  },
  upload: {
    findUnique: uploadFindUniqueMock,
    findMany: uploadFindManyMock,
  },
};

beforeEach(() => {
  getSessionUserMock.mockReset();
  transactionMock.mockReset();
  transactionMock.mockImplementation(
    (work: unknown[] | ((client: typeof tx) => Promise<unknown>)) =>
      Array.isArray(work) ? Promise.all(work) : work(tx),
  );
  lockMock.mockReset();
  publishedRuleCreateMock.mockReset();
  publishedRuleDeleteMock.mockReset();
  publishedRuleFindManyMock.mockReset();
  publishedRuleFindManyMock.mockResolvedValue([]);
  publishedRuleCountMock.mockReset();
  publishedRuleCountMock.mockResolvedValue(0);
  publishedRuleUpdateManyMock.mockReset();
  publishedRuleUpdateManyMock.mockResolvedValue({ count: 0 });
  publishedRuleFindUniqueMock.mockReset();
  publishedRuleFindUniqueMock.mockResolvedValue(null);
  publishedRuleFindUniqueOrThrowMock.mockReset();
  stakeholderCountMock.mockReset();
  stakeholderCountMock.mockResolvedValue(0);
  stakeholderCreateMock.mockReset();
  stakeholderCreateMock.mockImplementation(
    async ({ data }: { data: { email: string } }) => ({
      id: `row-${data.email}`,
    }),
  );
  stakeholderUpdateManyMock.mockReset();
  stakeholderUpdateManyMock.mockResolvedValue({ count: 1 });
  stakeholderDeleteManyMock.mockReset();
  stakeholderDeleteManyMock.mockResolvedValue({ count: 1 });
  rateLimitHitsConsumeMock.mockReset();
  rateLimitHitsConsumeMock.mockReturnValue({ ok: true as const });
  rateLimitCoolingDownMock.mockReset();
  rateLimitCoolingDownMock.mockReturnValue(false);
  sendInviteMock.mockReset();
  rateLimitKeyMock.mockReset();
  rateLimitHitsMock.mockReset();
  anonymousPublishBrowserIdMock.mockReset();
  issueGuestRuleClaimCookieMock.mockReset();
  uploadFindUniqueMock.mockReset();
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
  it("creates a rule for one press at a time when there are no stakeholder emails", async () => {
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
          draft: { answers: "v1" },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    // The uploads lock comes first, or a waiting cleanup can block both.
    expect(lockMock.mock.calls.map(([sql]) => sql.join("?"))).toEqual([
      expect.stringContaining("pg_advisory_xact_lock_shared"),
      expect.stringContaining("pg_advisory_xact_lock(hashtextextended"),
    ]);
    expect(stakeholderCreateMock).not.toHaveBeenCalled();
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
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith(
      "user-1",
      { answers: "v1" },
      {},
    );
  });

  it("deletes no draft when the page does not say which one it finished", async () => {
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
        body: JSON.stringify({ title: "T", summary: null, document: {} }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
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
          draft: { answers: "v1" },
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
          draft: { answers: "v1" },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledTimes(3);
  });

  describe("with a logo", () => {
    const ID = "11111111-1111-4111-8111-111111111111";
    const withLogo = { sections: [], communityAvatarUrl: `/api/uploads/${ID}` };

    async function finishWithLogo(over: object = {}) {
      publishedRuleCreateMock.mockResolvedValueOnce({
        id: "rule-logo",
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
            document: withLogo,
            ...over,
          }),
        }),
        undefined,
      );
      expect(res.status).toBe(200);
      return res.json();
    }
    const savedDocument = () =>
      publishedRuleCreateMock.mock.calls[0][0].data.document;

    it.each([
      ["an account", { id: "user-1", email: "owner@example.com" }],
      ["a guest", null],
    ])(
      "saves %s's Rule without a logo that is gone, and says so",
      async (_who, user) => {
        getSessionUserMock.mockResolvedValue(user);
        uploadFindUniqueMock.mockResolvedValue(null);
        expect(await finishWithLogo()).toMatchObject({ logoRemoved: true });
        expect(savedDocument()).toEqual({ sections: [] });
      },
    );

    it("looks again under the lock, as the file can go in between", async () => {
      uploadFindUniqueMock
        .mockResolvedValueOnce({ id: ID })
        .mockResolvedValueOnce(null);
      expect(await finishWithLogo()).toMatchObject({ logoRemoved: true });
      expect(savedDocument()).toEqual({ sections: [] });
    });

    it("keeps a logo that is there and says nothing", async () => {
      uploadFindUniqueMock.mockResolvedValue({ id: ID });
      expect(await finishWithLogo()).not.toHaveProperty("logoRemoved");
      expect(savedDocument()).toEqual(withLogo);
    });
  });

  describe("with a file in an agreement", () => {
    const ID = "22222222-2222-4222-8222-222222222222";
    const fileUrl = `/api/uploads/${ID}`;
    const document = {
      sections: [
        {
          categoryName: "Membership",
          entries: [
            {
              title: "Open Access",
              body: "",
              blocks: [{ label: "Form", body: "form.pdf", fileUrl }],
            },
          ],
        },
      ],
    };
    const account = { id: "user-1", email: "owner@example.com" };
    const press = { finishId: "a".repeat(64), finishPressedAt: 2 };
    const refusal = {
      error: { code: "file_missing" },
      details: { missingFiles: [fileUrl] },
    };

    const finish = (over: object = {}) =>
      POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "T",
            summary: null,
            document,
            ...over,
          }),
        }),
        undefined,
      );
    const savedRule = (over: object = {}) => ({
      id: `rule-of-${press.finishId}`,
      title: "T",
      summary: null,
      document,
      communityPlace: null,
      claimTokenHash: `claim-finish-${press.finishId}`,
      agreementRecordedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      finishPressedAt: new Date(1),
      ...over,
    });

    beforeEach(() => {
      uploadFindManyMock.mockReset().mockResolvedValue([]);
      publishedRuleCreateMock.mockResolvedValue(savedRule());
    });

    it.each([
      ["an account", account],
      ["a guest", null],
    ])(
      "saves nothing for %s when it is gone, and names it",
      async (_w, user) => {
        getSessionUserMock.mockResolvedValue(user);
        const res = await finish({
          ...(user ? { stakeholderEmails: ["rosa@example.org"] } : press),
        });
        expect(res.status).toBe(422);
        expect(await res.json()).toMatchObject(refusal);
        expect(publishedRuleCreateMock).not.toHaveBeenCalled();
        expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
        expect(sendInviteMock).not.toHaveBeenCalled();
        // The same press with the file added again must not have to wait.
        expect(rateLimitKeyMock).not.toHaveBeenCalled();
        expect(rateLimitHitsMock).not.toHaveBeenCalled();
        expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
      },
    );

    it("looks again right before the save", async () => {
      getSessionUserMock.mockResolvedValue(account);
      uploadFindManyMock.mockResolvedValueOnce([{ id: ID }]);
      const res = await finish();
      expect(res.status).toBe(422);
      expect(await res.json()).toMatchObject(refusal);
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
      expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
    });

    it("saves it when the file is there", async () => {
      getSessionUserMock.mockResolvedValue(account);
      uploadFindManyMock.mockResolvedValue([{ id: ID }]);
      expect((await finish()).status).toBe(200);
      expect(publishedRuleCreateMock.mock.calls[0][0].data.document).toEqual(
        document,
      );
    });

    it("still finds the Rule an account saved before", async () => {
      getSessionUserMock.mockResolvedValue(account);
      publishedRuleFindManyMock.mockResolvedValue([savedRule()]);
      const res = await finish();
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ alreadySaved: true });
    });

    it.each([
      [
        "answers the same press of a guest as before",
        200,
        { finishPressedAt: new Date(2) },
      ],
      ["leaves a guest's saved Rule alone on a later press", 422, {}],
      ["says when the Rule is in an account", 409, { claimTokenHash: null }],
    ])("%s", async (_name, status, over) => {
      getSessionUserMock.mockResolvedValue(null);
      publishedRuleFindUniqueMock.mockResolvedValue(savedRule(over));
      publishedRuleFindUniqueOrThrowMock.mockResolvedValue(savedRule(over));
      publishedRuleUpdateManyMock.mockResolvedValue({
        count: status === 422 ? 1 : 0,
      });
      expect((await finish(press)).status).toBe(status);
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
      if (status === 422) {
        expect(publishedRuleUpdateManyMock).not.toHaveBeenCalled();
      }
    });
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
          draft: { revision: "2026-01-01T00:00:00.000Z", answers: "v1" },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(publishedRuleCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          document: { orgType: "mutualAid", communityLocation: "Boulder" },
          orgType: "mutualAid",
          communityLocation: "Boulder",
        }),
      }),
    );
    const { data } = publishedRuleCreateMock.mock.calls[0][0];
    expect(data).not.toHaveProperty("uneditedCopy");
    expect(data).not.toHaveProperty("draft");
  });

  it("uses a transaction and sends stakeholder invites", async () => {
    const created = {
      id: "rule-new",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    publishedRuleCreateMock.mockResolvedValueOnce(created);
    sendInviteMock.mockResolvedValue(undefined);

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          draft: { answers: "v1" },
          stakeholderEmails: ["stakeholder@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    // The Rule with its people, then this person's mail starting and ending.
    expect(transactionMock).toHaveBeenCalledTimes(3);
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
    expect(stakeholderCreateMock.mock.calls[0]?.[0].data).toMatchObject({
      email: "stakeholder@example.com",
      sendingAt: expect.any(Date),
    });
    expect(stakeholderUpdateManyMock).toHaveBeenLastCalledWith({
      where: { id: "row-stakeholder@example.com", sendingAt: { not: null } },
      data: { sendingAt: null },
    });
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith(
      "user-1",
      { answers: "v1" },
      {},
    );
  });

  const send = (body: Record<string, unknown>) =>
    POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          stakeholderEmails: ["rosa@example.org", "dev@example.org"],
          ...body,
        }),
      }),
      undefined,
    );

  it("puts the message in every mail of the send and stores it nowhere", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    publishedRuleCreateMock.mockResolvedValueOnce({
      id: "rule-new",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    });
    sendInviteMock.mockImplementation(async ({ to }: { to: string }) => {
      if (to === "dev@example.org") throw new Error("smtp down");
    });

    const res = await send({
      inviteMessage: "MARKER we meet Sunday.\r\nBring a chair.",
      document: { sections: [], howToSuggestChanges: "OLD WORDS" },
    });

    expect(res.status).toBe(200);
    expect(
      sendInviteMock.mock.calls.map(([mail]) => [mail.to, mail.message]),
    ).toEqual(
      expect.arrayContaining([
        ["rosa@example.org", "MARKER we meet Sunday.\nBring a chair."],
        ["dev@example.org", "MARKER we meet Sunday.\nBring a chair."],
      ]),
    );
    expect(log).toHaveBeenCalled();
    const elsewhere = JSON.stringify([
      publishedRuleCreateMock.mock.calls,
      stakeholderCreateMock.mock.calls,
      stakeholderUpdateManyMock.mock.calls,
      deleteRuleDraftForUserMock.mock.calls,
      log.mock.calls,
      await res.json(),
    ]);
    expect(elsewhere).not.toContain("MARKER");
    expect(elsewhere).not.toContain("OLD WORDS");
    log.mockRestore();
  });

  it("refuses a message over 500 characters before anything is saved or sent", async () => {
    const res = await send({ inviteMessage: "a".repeat(501) });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain(
      "The message can have 500 characters at most.",
    );
    expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    expect(sendInviteMock).not.toHaveBeenCalled();
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });

  it("keeps the Rule and names everyone when no mail could be sent", async () => {
    const created = {
      id: "rule-new",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    publishedRuleCreateMock.mockResolvedValueOnce(created);
    sendInviteMock.mockRejectedValueOnce(new Error("smtp down"));

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Published title",
          summary: null,
          document: {},
          draft: { answers: "v1" },
          stakeholderEmails: ["stakeholder@example.com"],
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(publishedRuleDeleteMock).not.toHaveBeenCalled();
    expect(await res.json()).toMatchObject({
      rule: { id: "rule-new" },
      failedEmails: ["stakeholder@example.com"],
    });
    expect(stakeholderDeleteManyMock).toHaveBeenCalledWith({
      where: { id: "row-stakeholder@example.com", sendingAt: { not: null } },
    });
    expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith(
      "user-1",
      { answers: "v1" },
      {},
    );
  });

  it("keeps the rule when a later invite send fails after one succeeded", async () => {
    const created = {
      id: "rule-partial",
      title: "Published title",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
    };
    publishedRuleCreateMock.mockResolvedValueOnce(created);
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
    expect(stakeholderDeleteManyMock).toHaveBeenCalledTimes(1);
    expect(stakeholderDeleteManyMock).toHaveBeenCalledWith({
      where: { id: "row-second@example.com", sendingAt: { not: null } },
    });
  });

  it.each([
    [["ana@example.org", "<Dev@example.org>", "rosa@example.org"], 2],
    [["<Dev@example.org>"], 0],
  ])(
    "saves the Rule and names only the refused address in %j",
    async (list, sent) => {
      publishedRuleCreateMock.mockResolvedValueOnce({
        id: "rule-new",
        title: "Published title",
        summary: null,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      });
      sendInviteMock.mockResolvedValue(undefined);

      const res = await POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Published title",
            summary: null,
            document: {},
            stakeholderEmails: list,
          }),
        }),
        undefined,
      );

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        rule: { id: "rule-new" },
        failedEmails: ["<dev@example.org>"],
      });
      expect(sendInviteMock).toHaveBeenCalledTimes(sent);
      expect(stakeholderCreateMock).toHaveBeenCalledTimes(sent);
    },
  );

  describe("pressing Finish again after the answer was lost", () => {
    const savedRule = {
      id: "rule-saved",
      title: "Juniper Street Food Share",
      summary: null,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
      document: { b: { d: 1, c: [1, 2] }, a: "x" },
    };

    function publish(document: unknown) {
      return POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Juniper Street Food Share",
            summary: null,
            document,
            stakeholderEmails: ["rosa@example.org"],
            draft: { revision: "2026-01-01T00:00:00.000Z", answers: "v1" },
          }),
        }),
        undefined,
      );
    }

    it("answers with the Rule already saved, spends no limit and mails nobody", async () => {
      publishedRuleFindManyMock.mockResolvedValueOnce([savedRule]);

      const res = await publish({ a: "x", b: { c: [1, 2], d: 1 } });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        rule: { id: "rule-saved" },
        alreadySaved: true,
      });
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
      expect(transactionMock).not.toHaveBeenCalled();
      expect(sendInviteMock).not.toHaveBeenCalled();
      expect(rateLimitKeyMock).not.toHaveBeenCalled();
      expect(rateLimitHitsMock).not.toHaveBeenCalled();
      expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
      expect(deleteRuleDraftForUserMock).toHaveBeenCalledWith(
        "user-1",
        { revision: new Date("2026-01-01T00:00:00.000Z"), answers: "v1" },
        savedRule.document,
      );
      expect(publishedRuleFindManyMock.mock.calls[0]?.[0]).toMatchObject({
        where: { userId: "user-1", title: "Juniper Street Food Share" },
      });
    });

    it("saves a new Rule when anything in it differs", async () => {
      publishedRuleFindManyMock.mockResolvedValueOnce([savedRule]);
      publishedRuleCreateMock.mockResolvedValueOnce({
        ...savedRule,
        id: "rule-second",
      });

      const res = await publish({ a: "x", b: { c: [2, 1], d: 1 } });

      const body = (await res.json()) as Record<string, unknown>;
      expect(body).toMatchObject({ rule: { id: "rule-second" } });
      expect(body).not.toHaveProperty("alreadySaved");
    });

    it("finds a Rule that still holds the older words for changes", async () => {
      publishedRuleFindManyMock.mockResolvedValueOnce([
        {
          ...savedRule,
          document: {
            ...savedRule.document,
            howToSuggestChanges: "Email Maya",
          },
        },
      ]);

      const res = await publish(savedRule.document);

      expect(await res.json()).toMatchObject({ alreadySaved: true });
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    });

    it("answers with the Rule another press saved while this one waited", async () => {
      publishedRuleFindManyMock
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([savedRule]);

      const res = await publish(savedRule.document);

      expect(await res.json()).toMatchObject({
        rule: { id: "rule-saved" },
        alreadySaved: true,
      });
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
      expect(sendInviteMock).not.toHaveBeenCalled();
    });
  });

  describe("limits on a Rule with invitations", () => {
    function publishWithInvite() {
      return POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Juniper Street Food Share",
            summary: null,
            document: {},
            stakeholderEmails: ["rosa@example.org"],
          }),
        }),
        undefined,
      );
    }

    it("refuses the 21st Rule of the day without using up invitations", async () => {
      publishedRuleCountMock.mockResolvedValue(20);

      const res = await publishWithInvite();

      expect(res.status).toBe(429);
      expect(await res.json()).toMatchObject({
        error: {
          message:
            "You can start up to 20 Rules a day. Ask an organizer if your community needs more.",
        },
      });
      expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
      expect(rateLimitKeyMock).not.toHaveBeenCalled();
    });

    it("refuses the 301st invitation of the day without starting the wait", async () => {
      stakeholderCountMock.mockResolvedValue(300);

      const res = await publishWithInvite();

      expect(res.status).toBe(429);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body).toMatchObject({
        error: {
          message:
            "You can send up to 300 invitations a day. Ask an organizer if your community needs more.",
        },
      });
      expect(body).not.toHaveProperty("details");
      expect(rateLimitKeyMock).not.toHaveBeenCalled();
      expect(transactionMock).not.toHaveBeenCalled();
    });

    it("asks an account to wait a minute without using up its invitations", async () => {
      rateLimitCoolingDownMock.mockReturnValue(true);
      rateLimitKeyMock.mockReturnValue({ ok: false, retryAfterMs: 12_000 });

      const res = await publishWithInvite();

      expect(res.status).toBe(429);
      expect(await res.json()).toMatchObject({
        details: { retryAfterMs: 12_000 },
      });
      expect(rateLimitKeyMock).toHaveBeenCalledWith(
        "publish-stakeholders-account:user-1",
        60_000,
      );
      expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
    });
  });

  it("mails five people at a time and names the refused in list order", async () => {
    const emails = Array.from({ length: 12 }, (_, i) => `p${i}@example.org`);
    const refused = ["p1@example.org", "p7@example.org", "p11@example.org"];
    transactionMock.mockResolvedValueOnce({
      rule: {
        id: "rule-many",
        title: "Juniper Street Food Share",
        summary: null,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      },
      invites: emails.map((email) => ({
        id: `row-${email}`,
        email,
        token: `token-${email}`,
      })),
    });
    let open = 0;
    let mostOpen = 0;
    sendInviteMock.mockImplementation(async ({ to }: { to: string }) => {
      open += 1;
      mostOpen = Math.max(mostOpen, open);
      // The first refusal answers last.
      await new Promise((done) => setTimeout(done, to === refused[0] ? 60 : 5));
      open -= 1;
      if (refused.includes(to)) throw new Error("refused");
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Juniper Street Food Share",
          summary: null,
          document: {},
          stakeholderEmails: emails,
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(mostOpen).toBe(5);
    expect(sendInviteMock.mock.calls.map(([mail]) => mail.to)).toEqual(emails);
    expect((await res.json()).failedEmails).toEqual(refused);
    expect(
      stakeholderDeleteManyMock.mock.calls
        .map(([args]) => args.where.id)
        .sort(),
    ).toEqual(refused.map((email) => `row-${email}`).sort());
  });

  describe("a request that names the account its page shows", () => {
    const finish = (shownAccount: string, body: string) =>
      POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-Shown-Account": shownAccount,
          },
          body,
        }),
        undefined,
      );

    it.each([
      ["another account is logged in", { id: "user-1", email: "a@b.c" }, 409],
      ["nobody is logged in", null, 401],
    ])(
      "applies only to the account the page shows: %s",
      async (_name, user, status) => {
        getSessionUserMock.mockResolvedValue(user);
        // Refused before the body is read, so an unreadable one gives no 400.
        const res = await finish("user-2", "{");
        expect(res.status).toBe(status);
        expect(rateLimitKeyMock).not.toHaveBeenCalled();
        expect(rateLimitHitsMock).not.toHaveBeenCalled();
        expect(rateLimitHitsConsumeMock).not.toHaveBeenCalled();
        expect(anonymousPublishBrowserIdMock).not.toHaveBeenCalled();
        expect(publishedRuleCreateMock).not.toHaveBeenCalled();
        expect(issueGuestRuleClaimCookieMock).not.toHaveBeenCalled();
      },
    );

    it("saves the Rule for the account that is logged in", async () => {
      publishedRuleCreateMock.mockResolvedValueOnce({
        id: "rule-1",
        title: "T",
        summary: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      });
      const res = await finish(
        "user-1",
        JSON.stringify({ title: "T", summary: null, document: {} }),
      );
      expect(res.status).toBe(200);
      expect(publishedRuleCreateMock).toHaveBeenCalledTimes(1);
    });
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
          stakeholderEmails: ["invitee@example.com", "not an address"],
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
    expect(sendInviteMock).not.toHaveBeenCalled();
    const body = (await res.json()) as { rule: { id: string } };
    expect(body.rule.id).toBe("rule-guest");
    expect(deleteRuleDraftForUserMock).not.toHaveBeenCalled();
  });

  describe("a guest's Finish that is sent again", () => {
    const finishId = "5e".repeat(32);
    const id = `rule-of-${finishId}`;
    const claimTokenHash = `claim-finish-${finishId}`;
    const saved = {
      id,
      claimTokenHash,
      title: "Changed name",
      summary: null,
      document: {},
      createdAt: new Date("2026-01-03T00:00:00.000Z"),
    };
    const finish = () =>
      POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Changed name",
            summary: null,
            document: {},
            finishId,
            finishPressedAt: 2,
          }),
        }),
        undefined,
      );

    beforeEach(() => {
      getSessionUserMock.mockResolvedValue(null);
      issueGuestRuleClaimCookieMock.mockReset();
    });

    it("answers with the Rule the first press saved, before any limit", async () => {
      publishedRuleUpdateManyMock.mockResolvedValue({ count: 1 });
      publishedRuleFindUniqueMock.mockResolvedValue(saved);
      publishedRuleFindUniqueOrThrowMock.mockResolvedValue(saved);
      rateLimitKeyMock.mockClear();
      rateLimitHitsMock.mockClear();

      const res = await finish();

      expect(res.status).toBe(200);
      const body = (await res.json()) as { rule: { id: string } };
      expect(body.rule.id).toBe(id);
      expect(body).not.toHaveProperty("kept");
      expect(publishedRuleUpdateManyMock).toHaveBeenCalledWith({
        where: {
          id,
          claimTokenHash,
          userId: null,
          agreementRecordedAt: null,
          updatedAt: saved.createdAt,
          finishPressedAt: { lt: new Date(2) },
        },
        data: expect.objectContaining({
          title: "Changed name",
          finishPressedAt: new Date(2),
          updatedAt: saved.createdAt,
        }),
      });
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
      expect(rateLimitKeyMock).not.toHaveBeenCalled();
      expect(rateLimitHitsMock).not.toHaveBeenCalled();
      expect(issueGuestRuleClaimCookieMock).toHaveBeenCalledWith(
        `finish-${finishId}`,
      );
    });

    it("saves the first press under the id's own secret, and counts it", async () => {
      publishedRuleCreateMock.mockResolvedValue(saved);
      rateLimitKeyMock.mockClear();

      expect((await finish()).status).toBe(200);

      expect(publishedRuleCreateMock).toHaveBeenCalledWith({
        data: expect.objectContaining({
          id,
          userId: null,
          claimTokenHash,
          finishPressedAt: new Date(2),
        }),
      });
      expect(rateLimitKeyMock).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["an id that is not one", { finishId: "1", finishPressedAt: 1 }],
      ["an id without the time of the press", { finishId }],
      ["the time 0", { finishId, finishPressedAt: 0 }],
      ["half a millisecond", { finishId, finishPressedAt: 1.5 }],
      ["a time as text", { finishId, finishPressedAt: "2" }],
      [
        "a time after the year 9999",
        { finishId, finishPressedAt: 253402300800000 },
      ],
    ])("refuses %s", async (_, sent) => {
      const res = await POST(
        new NextRequest("https://x.test/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "T",
            summary: null,
            document: {},
            ...sent,
          }),
        }),
        undefined,
      );
      expect(res.status).toBe(400);
      expect(publishedRuleCreateMock).not.toHaveBeenCalled();
    });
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
