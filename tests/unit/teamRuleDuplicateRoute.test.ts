import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const createMock = vi.fn();
const countMock = vi.fn();
const findUploadsMock = vi.fn();
const linkUploadsMock = vi.fn();
const findFirstMock = vi.fn();
const getSessionUserMock = vi.fn();
const browserHoldsUploadGrantMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: async (save: (_tx: unknown) => unknown) =>
      save((await import("../../lib/server/db")).prisma),
    upload: {
      findMany: (...args: unknown[]) => findUploadsMock(...args),
      updateMany: (...args: unknown[]) => linkUploadsMock(...args),
    },
    $executeRaw: async () => 1,
    publishedRule: {
      create: (...args: unknown[]) => createMock(...args),
      findFirst: (...args: unknown[]) => findFirstMock(...args),
      count: () => countMock(),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/uploadGrantCookie", () => ({
  browserHoldsUploadGrant: () => browserHoldsUploadGrantMock(),
}));

import { TEAM_RULE_SECTIONS } from "../../lib/create/teamRule";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";
import { POST } from "../../app/api/team-rule/duplicate/route";

function post(title = "Cedar Tenants", communityAvatarUrl?: string) {
  return POST(
    new NextRequest("https://x.test/api/team-rule/duplicate", {
      method: "POST",
      body: JSON.stringify({ title, communityAvatarUrl }),
      headers: { "content-type": "application/json" },
    }),
    undefined as never,
  );
}

beforeEach(() => {
  pruneRateLimitKeys(Infinity);
  vi.resetAllMocks();
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
  findFirstMock.mockResolvedValue(null);
  countMock.mockResolvedValue(0);
  createMock.mockImplementation(async ({ data }) => ({ ...data, id: "r-new" }));
});

describe("POST /api/team-rule/duplicate", () => {
  it("returns 401 when not signed in", async () => {
    getSessionUserMock.mockResolvedValue(null);
    expect((await post()).status).toBe(401);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("asks for a name before it makes a copy", async () => {
    expect((await post("   ")).status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("copies the built-in Rule word for word when none is stored", async () => {
    const res = await post(" Cedar Tenants ");
    expect(res.status).toBe(200);
    const { data } = createMock.mock.calls[0][0];
    expect(data).toMatchObject({
      userId: "u1",
      title: "Cedar Tenants",
      summary: null,
      uneditedCopy: true,
    });
    expect(
      parsePublishedDocumentForCommunityRuleDisplay(data.document),
    ).toEqual(TEAM_RULE_SECTIONS);
    const { rule } = await res.json();
    expect(rule).toMatchObject({
      id: "r-new",
      copiedFromTitle: "CommunityRule Creative Team",
      copiedNameHit: {
        entryTitle: "Who does what",
        lines: 3,
        namesPeople: true,
      },
    });
  });

  it("copies the stored Rule that Home shows, without its logo or color", async () => {
    const sections = [
      {
        categoryName: "Values",
        entries: [{ title: "Care", body: "We care." }],
      },
    ];
    findFirstMock.mockResolvedValue({
      document: {
        sections,
        surfaceColor: "#ffffff",
        communityAvatarUrl: "/api/uploads/x",
      },
    });
    const res = await post();
    expect(createMock.mock.calls[0][0].data.document).toEqual({ sections });
    expect((await res.json()).rule.copiedNameHit).toBeNull();
  });

  it.each([
    ["puts the logo on the copy", true],
    ["makes the copy without somebody else's logo", false],
  ])("%s", async (_name, isTheirs) => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const logoUrl = `/api/uploads/${id}`;
    browserHoldsUploadGrantMock.mockResolvedValue(isTheirs);
    findUploadsMock.mockResolvedValue([
      { id, userId: null, draftId: null, ruleId: null },
    ]);
    linkUploadsMock.mockResolvedValue({ count: 1 });
    const res = await post("Cedar Tenants", logoUrl);
    expect(res.status).toBe(200);
    const { rule, logoRemoved } = await res.json();
    expect(rule.document.communityAvatarUrl).toBe(
      isTheirs ? logoUrl : undefined,
    );
    expect(logoRemoved).toBe(isTheirs ? undefined : true);
    expect(createMock.mock.calls[0][0].data.document).toEqual(rule.document);
    expect(linkUploadsMock).toHaveBeenCalledTimes(isTheirs ? 1 : 0);
  });

  it("makes one copy a minute, for each person", async () => {
    expect((await post()).status).toBe(200);
    const second = await post("Cedar Tenants again");
    expect(second.status).toBe(429);
    expect((await second.json()).details.retryAfterMs).toBeGreaterThan(0);
    expect(createMock).toHaveBeenCalledOnce();

    getSessionUserMock.mockResolvedValue({ id: "u2", email: "b@b.c" });
    expect((await post()).status).toBe(200);
  });

  it.each([
    ["counting", countMock],
    ["saving", createMock],
  ])("can be tried again at once after %s failed", async (_name, mock) => {
    mock.mockRejectedValueOnce(new Error("no database"));
    expect((await post()).status).toBe(500);
    expect((await post()).status).toBe(200);
  });
});
