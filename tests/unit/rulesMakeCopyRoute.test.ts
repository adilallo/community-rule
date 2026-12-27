import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirstStakeholderMock = vi.fn();
const createRuleMock = vi.fn();
const deleteRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
const rateLimitReleaseMock = vi.fn();
let isInviteSession = false;
const rateLimitKeyMock = vi.fn(
  (
    _key: string,
    _minIntervalMs: number,
  ): { ok: true } | { ok: false; retryAfterMs: number } => ({ ok: true }),
);

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
}));

vi.mock("../../lib/server/session", () => ({
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession,
  }),
  openFilesToInviteSession: vi.fn(),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (key: string, minIntervalMs: number) =>
    rateLimitKeyMock(key, minIntervalMs),
  rateLimitRelease: (key: string) => rateLimitReleaseMock(key),
  rateLimitHits: () => ({ ok: true as const }),
  rateLimitHitsConsume: () => ({ ok: true as const }),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $executeRaw: async () => 1,
    $transaction: (writes: unknown[]) => Promise.all(writes),
    ruleStakeholder: {
      findFirst: (...args: unknown[]) => findFirstStakeholderMock(...args),
    },
    publishedRule: {
      create: (...args: unknown[]) => createRuleMock(...args),
      delete: (...args: unknown[]) => deleteRuleMock(...args),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

vi.mock("../../lib/server/uploads/copyNamedUploads", () => ({
  copyNamedUploadsForRule: vi.fn(
    async ({ document }: { document: unknown }) => document,
  ),
}));

import { POST } from "../../app/api/rules/[id]/make-copy/route";
import { copyNamedUploadsForRule } from "../../lib/server/uploads/copyNamedUploads";

const viewer = { id: "user-2", email: "reader@example.com" };
const routeCtx = { params: Promise.resolve({ id: "rule-1" }) };

beforeEach(() => {
  isInviteSession = false;
  findFirstStakeholderMock.mockReset();
  createRuleMock.mockReset();
  deleteRuleMock.mockReset();
  getSessionUserMock.mockReset();
  deleteRuleMock.mockResolvedValue({});
  rateLimitReleaseMock.mockReset();
  rateLimitKeyMock.mockReset();
  rateLimitKeyMock.mockReturnValue({ ok: true as const });
  getSessionUserMock.mockResolvedValue(viewer);
  vi.mocked(copyNamedUploadsForRule).mockReset();
  vi.mocked(copyNamedUploadsForRule).mockImplementation(
    async ({ document }: { document: unknown }) => document,
  );
});

describe("POST /api/rules/[id]/make-copy", () => {
  it("returns 401 when unauthenticated", async () => {
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "New group" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when the viewer is not an invited reader", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce(null);
    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "New group" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(404);
    expect(createRuleMock).not.toHaveBeenCalled();
  });

  it("copies cards and text, not the original name or description", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      rule: {
        id: "rule-1",
        title: "Juniper Street Food Share",
        userId: "owner-1",
        document: {
          title: "Juniper Street Food Share",
          communityContext: "A neighborhood share.",
          communityAvatarUrl: "https://example.test/a.png",
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Care",
                  body: "Juniper Street Food Share cares.",
                },
              ],
            },
          ],
        },
      },
    });
    createRuleMock.mockResolvedValueOnce({
      id: "rule-copy",
      title: "New group",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "New group" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(200);
    expect(createRuleMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: viewer.id,
        title: "New group",
        summary: null,
        uneditedCopy: true,
        document: expect.not.objectContaining({
          title: "Juniper Street Food Share",
          communityContext: "A neighborhood share.",
          communityAvatarUrl: "https://example.test/a.png",
        }),
      }),
    });
    const body = (await res.json()) as {
      rule: {
        id: string;
        copiedFromTitle: string;
        copiedNameHit: { entryTitle: string } | null;
      };
    };
    expect(body.rule.id).toBe("rule-copy");
    expect(body.rule.copiedFromTitle).toBe("Juniper Street Food Share");
    expect(body.rule.copiedNameHit?.entryTitle).toBe("Care");
    expect(copyNamedUploadsForRule).toHaveBeenCalledWith({
      document: expect.not.objectContaining({
        communityAvatarUrl: "https://example.test/a.png",
      }),
      sourceRuleId: "rule-1",
      destRuleId: "rule-copy",
      userId: viewer.id,
    });
  });

  it("returns copied attachment paths from the new Rule's files", async () => {
    const ATTACH = "550e8400-e29b-41d4-a716-446655440000";
    const COPIED = "550e8400-e29b-41d4-a716-446655440099";
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      rule: {
        id: "rule-1",
        title: "Juniper Street Food Share",
        userId: "owner-1",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Care",
                  body: "We care.",
                  blocks: [{ assetUrl: `/api/uploads/${ATTACH}` }],
                },
              ],
            },
          ],
        },
      },
    });
    createRuleMock.mockResolvedValueOnce({
      id: "rule-copy",
      title: "New group",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    vi.mocked(copyNamedUploadsForRule).mockResolvedValueOnce({
      sections: [
        {
          categoryName: "Values",
          entries: [
            {
              title: "Care",
              body: "We care.",
              blocks: [{ assetUrl: `/api/uploads/${COPIED}` }],
            },
          ],
        },
      ],
    });

    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "New group" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { rule: { document: unknown } };
    expect(body.rule.document).toEqual({
      sections: [
        {
          categoryName: "Values",
          entries: [
            {
              title: "Care",
              body: "We care.",
              blocks: [{ assetUrl: `/api/uploads/${COPIED}` }],
            },
          ],
        },
      ],
    });
    expect(deleteRuleMock).not.toHaveBeenCalled();
  });

  it("removes the new rule when copying its uploads fails", async () => {
    findFirstStakeholderMock.mockResolvedValueOnce({
      id: "st-1",
      rule: {
        id: "rule-1",
        title: "Juniper Street Food Share",
        userId: "owner-1",
        document: {
          sections: [{ categoryName: "Values", entries: [] }],
        },
      },
    });
    createRuleMock.mockResolvedValueOnce({
      id: "rule-copy",
      title: "New group",
      summary: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    vi.mocked(copyNamedUploadsForRule).mockRejectedValueOnce(
      new Error("persist failed"),
    );

    const res = await POST(
      new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "New group" }),
        headers: { "content-type": "application/json" },
      }),
      routeCtx,
    );
    expect(res.status).toBe(500);
    expect(deleteRuleMock).toHaveBeenCalledWith({ where: { id: "rule-copy" } });
    expect(rateLimitReleaseMock).toHaveBeenCalledTimes(1);
  });

  describe("the wait of a minute between two copies", () => {
    const makeCopy = () =>
      POST(
        new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
          method: "POST",
          body: JSON.stringify({ title: "New group" }),
          headers: { "content-type": "application/json" },
        }),
        routeCtx,
      );
    const invitedRule = (userId: string) => ({
      id: "st-1",
      rule: {
        id: "rule-1",
        title: "Juniper Street Food Share",
        userId,
        document: { sections: [{ categoryName: "Values", entries: [] }] },
      },
    });

    it("says how long is left", async () => {
      rateLimitKeyMock.mockReturnValueOnce({ ok: false, retryAfterMs: 42_000 });
      const res = await makeCopy();
      expect(res.status).toBe(429);
      expect(createRuleMock).not.toHaveBeenCalled();
      expect(rateLimitReleaseMock).not.toHaveBeenCalled();
    });

    it("starts with a finished copy", async () => {
      findFirstStakeholderMock.mockResolvedValueOnce(invitedRule("owner-1"));
      createRuleMock.mockResolvedValueOnce({
        id: "rule-copy",
        title: "New group",
        summary: null,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        updatedAt: new Date("2026-01-01T00:00:00Z"),
      });
      expect((await makeCopy()).status).toBe(200);
      expect(rateLimitReleaseMock).not.toHaveBeenCalled();
    });

    it.each([
      ["the Rule is gone", 404, () => null, null],
      ["the Rule is your own", 403, () => invitedRule(viewer.id), null],
      [
        "saving fails",
        500,
        () => invitedRule("owner-1"),
        new Error("no database"),
      ],
    ] as const)(
      "does not start when %s",
      async (_name, status, found, error) => {
        findFirstStakeholderMock.mockResolvedValueOnce(found());
        if (error) createRuleMock.mockRejectedValueOnce(error);
        expect((await makeCopy()).status).toBe(status);
        expect(rateLimitReleaseMock).toHaveBeenCalledWith(
          rateLimitKeyMock.mock.calls[0][0],
        );
      },
    );

    it("does not start when an opened invitation has ended", async () => {
      isInviteSession = true;
      findFirstStakeholderMock.mockResolvedValueOnce(null);
      expect((await makeCopy()).status).toBe(401);
      expect(rateLimitReleaseMock).toHaveBeenCalledOnce();
    });
  });
});
