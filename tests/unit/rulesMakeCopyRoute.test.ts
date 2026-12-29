import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findFirstStakeholderMock = vi.fn();
const createRuleMock = vi.fn();
const deleteRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
const countMock = vi.fn();
const findUploadsMock = vi.fn();
const linkUploadsMock = vi.fn();
const browserHoldsUploadGrantMock = vi.fn();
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
    $transaction: async (save: (_tx: unknown) => unknown) =>
      save((await import("../../lib/server/db")).prisma),
    upload: {
      findMany: (...args: unknown[]) => findUploadsMock(...args),
      updateMany: (...args: unknown[]) => linkUploadsMock(...args),
    },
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

vi.mock("../../lib/server/uploads/uploadGrantCookie", () => ({
  browserHoldsUploadGrant: () => browserHoldsUploadGrantMock(),
}));

import { POST } from "../../app/api/rules/[id]/make-copy/route";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";
import { openFilesToInviteSession } from "../../lib/server/session";
import { copyNamedUploadsForRule } from "../../lib/server/uploads/copyNamedUploads";

const viewer = { id: "user-2", email: "reader@example.com" };
const routeCtx = { params: Promise.resolve({ id: "rule-1" }) };

beforeEach(() => {
  isInviteSession = false;
  findUploadsMock.mockReset().mockResolvedValue([]);
  linkUploadsMock.mockReset().mockResolvedValue({ count: 1 });
  browserHoldsUploadGrantMock.mockReset().mockResolvedValue(false);
  vi.mocked(openFilesToInviteSession).mockReset();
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
      except: [],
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

  describe("with a logo", () => {
    const LOGO = "550e8400-e29b-41d4-a716-446655440000";
    const logoUrl = `/api/uploads/${LOGO}`;
    const sections = [{ categoryName: "Values", entries: [] }];
    const makeCopy = (communityAvatarUrl = logoUrl) =>
      POST(
        new NextRequest("https://x.test/api/rules/rule-1/make-copy", {
          method: "POST",
          body: JSON.stringify({ title: "New group", communityAvatarUrl }),
          headers: { "content-type": "application/json" },
        }),
        routeCtx,
      );
    const file = (row: object = {}) => ({
      id: LOGO,
      userId: null,
      draftId: null,
      ruleId: null,
      ...row,
    });

    beforeEach(() => {
      findFirstStakeholderMock.mockResolvedValue({
        id: "st-1",
        rule: {
          id: "rule-1",
          title: "Juniper Street Food Share",
          userId: "owner-1",
          document: {
            sections,
            communityAvatarUrl: "/api/uploads/the-other-logo",
          },
        },
      });
      createRuleMock.mockImplementation(async ({ data }) => ({
        ...data,
        id: "rule-copy",
      }));
    });

    it.each([
      ["this browser uploaded", true, file(), true],
      ["this account uploaded", false, file({ userId: viewer.id }), false],
    ])(
      "puts a logo %s on the copy",
      async (_name, isInvitation, row, hasGrant) => {
        isInviteSession = isInvitation;
        browserHoldsUploadGrantMock.mockResolvedValue(hasGrant);
        findUploadsMock.mockResolvedValue([row]);
        const res = await makeCopy();
        expect(res.status).toBe(200);
        const document = { sections, communityAvatarUrl: logoUrl };
        expect(createRuleMock.mock.calls[0][0].data.document).toEqual(document);
        const body = await res.json();
        expect(body.rule.document).toEqual(document);
        expect(body).not.toHaveProperty("logoRemoved");
        expect(copyNamedUploadsForRule).toHaveBeenCalledWith(
          expect.objectContaining({ except: [LOGO] }),
        );
        expect(linkUploadsMock).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ ruleId: "rule-copy" }),
          }),
        );
        if (isInvitation) {
          expect(openFilesToInviteSession).toHaveBeenCalledExactlyOnceWith([
            LOGO,
          ]);
        }
      },
    );

    it.each([
      ["is gone", null, true],
      ["another browser uploaded", file(), false],
      ["another account uploaded", file({ userId: "user-9" }), true],
      // Opening an invitation is no login, so it does not reach the account.
      ["the invited account uploaded", file({ userId: viewer.id }), true],
      ["another Rule shows", file({ ruleId: "rule-9" }), true],
      ["a draft holds", file({ draftId: "draft-9" }), true],
    ])(
      "makes the copy without a logo that %s, and keeps the file closed",
      async (_name, row, hasGrant) => {
        isInviteSession = true;
        browserHoldsUploadGrantMock.mockResolvedValue(hasGrant);
        findUploadsMock.mockResolvedValue(row ? [row] : []);
        const res = await makeCopy();
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.logoRemoved).toBe(true);
        expect(body.rule.document).toEqual({ sections });
        expect(createRuleMock.mock.calls[0][0].data.document).toEqual({
          sections,
        });
        expect(linkUploadsMock).not.toHaveBeenCalled();
        expect(openFilesToInviteSession).toHaveBeenCalledExactlyOnceWith([]);
      },
    );

    it("leaves the logo free for another try when the files cannot be copied", async () => {
      browserHoldsUploadGrantMock.mockResolvedValue(true);
      findUploadsMock.mockResolvedValue([file()]);
      vi.mocked(copyNamedUploadsForRule).mockRejectedValueOnce(
        new Error("persist failed"),
      );
      expect((await makeCopy()).status).toBe(500);
      expect(linkUploadsMock).not.toHaveBeenCalled();
      expect(await (await makeCopy()).json()).toMatchObject({
        rule: { document: { communityAvatarUrl: logoUrl } },
      });
    });

    it.each(["https://example.test/a.png", "/api/uploads/../session", "/x"])(
      "refuses %s as a logo",
      async (address) => {
        expect((await makeCopy(address)).status).toBe(400);
        expect(createRuleMock).not.toHaveBeenCalled();
      },
    );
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
