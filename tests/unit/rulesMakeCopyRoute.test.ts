import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirstStakeholderMock = vi.fn();
const createRuleMock = vi.fn();
const deleteRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
const countMock = vi.fn();
let isInviteSession = false;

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
      count: () => countMock(),
    },
  },
}));

vi.mock("../../lib/server/uploads/copyNamedUploads", () => ({
  copyNamedUploadsForRule: vi.fn(
    async ({ document }: { document: unknown }) => document,
  ),
}));

import { POST } from "../../app/api/rules/[id]/make-copy/route";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";
import { openFilesToInviteSession } from "../../lib/server/session";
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
  countMock.mockReset().mockResolvedValue(0);
  pruneRateLimitKeys(Infinity);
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
    const sections = [{ categoryName: "Values", entries: [] }];
    const invitedRule = (
      userId = "owner-1",
      document: object = { sections },
    ) => ({
      id: "st-1",
      rule: {
        id: "rule-1",
        title: "Juniper Street Food Share",
        userId,
        document,
      },
    });
    const down = new Error("no database");
    const tooDeep = JSON.parse("[".repeat(200) + "]".repeat(200));

    beforeEach(() => {
      findFirstStakeholderMock.mockResolvedValue(invitedRule());
      createRuleMock.mockResolvedValue({
        id: "rule-copy",
        title: "New group",
        summary: null,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        updatedAt: new Date("2026-01-01T00:00:00Z"),
      });
    });

    it("starts with a finished copy, and says how long is left", async () => {
      expect((await makeCopy()).status).toBe(200);
      const second = await makeCopy();
      expect(second.status).toBe(429);
      expect((await second.json()).details.retryAfterMs).toBeGreaterThan(0);
      expect(createRuleMock).toHaveBeenCalledOnce();
    });

    it.each([
      [
        "the invitation cannot be looked up",
        500,
        () => findFirstStakeholderMock.mockRejectedValueOnce(down),
      ],
      [
        "the Rule is gone",
        404,
        () => findFirstStakeholderMock.mockResolvedValueOnce(null),
      ],
      [
        "the Rule is your own",
        403,
        () =>
          findFirstStakeholderMock.mockResolvedValueOnce(
            invitedRule(viewer.id),
          ),
      ],
      [
        "your Rules cannot be counted",
        500,
        () => countMock.mockRejectedValueOnce(down),
      ],
      [
        "you have your Rules for today",
        429,
        () => countMock.mockResolvedValueOnce(20),
      ],
      [
        "the Rule cannot be copied",
        400,
        () =>
          findFirstStakeholderMock.mockResolvedValueOnce(
            invitedRule("owner-1", { sections, tooDeep }),
          ),
      ],
      ["saving fails", 500, () => createRuleMock.mockRejectedValueOnce(down)],
      [
        "its files cannot be copied",
        500,
        () => vi.mocked(copyNamedUploadsForRule).mockRejectedValueOnce(down),
      ],
    ])("does not start when %s", async (_name, status, fail) => {
      fail();
      expect((await makeCopy()).status).toBe(status);
      expect((await makeCopy()).status).toBe(200);
    });

    it("starts when the copy is still there after its files failed", async () => {
      vi.mocked(copyNamedUploadsForRule).mockRejectedValueOnce(down);
      deleteRuleMock.mockRejectedValueOnce(down);
      expect((await makeCopy()).status).toBe(500);
      expect((await makeCopy()).status).toBe(429);
    });

    it("starts when only opening the copied files fails", async () => {
      isInviteSession = true;
      vi.mocked(openFilesToInviteSession).mockRejectedValueOnce(down);
      expect((await makeCopy()).status).toBe(500);
      expect((await makeCopy()).status).toBe(429);
    });

    it("does not start when an opened invitation has ended", async () => {
      isInviteSession = true;
      findFirstStakeholderMock.mockResolvedValueOnce(null);
      expect((await makeCopy()).status).toBe(401);
      isInviteSession = false;
      expect((await makeCopy()).status).toBe(200);
    });
  });
});
