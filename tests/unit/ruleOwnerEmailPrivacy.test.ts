import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import { pageMarkup } from "../utils/pageMarkup";

const OWNER_EMAIL = "pen-holder@example.org";
const getSessionUserMock = vi.fn();
let stored: Record<string, unknown>;

/** Returns only what the query selected, as Prisma does. */
function project(value: unknown, select: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => project(item, select));
  if (value === null || typeof value !== "object") return value;
  if (select === undefined || select === true) return value;
  return Object.fromEntries(
    Object.entries(select as Record<string, unknown>)
      .filter(([, wanted]) => wanted)
      .map(([key, wanted]) => [
        key,
        project(
          (value as Record<string, unknown>)[key],
          wanted === true ? true : (wanted as { select?: unknown }).select,
        ),
      ]),
  );
}

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "test-pepper-16chars",
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: async (args: { select?: unknown }) =>
        project(stored, args.select),
      findMany: async (args: { select?: unknown }) =>
        project([stored], args.select),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.8" }),
  cookies: async () => ({ get: () => undefined }),
}));

import { GET as GET_LIST } from "../../app/api/rules/route";
import { GET as GET_RULE } from "../../app/api/rules/[id]/route";
import RulePage, {
  generateMetadata as ruleMetadata,
} from "../../app/(marketing)/rules/[id]/page";
import SharedRulePage, {
  generateMetadata as sharedRuleMetadata,
} from "../../app/(marketing)/r/[shareSlug]/page";

const params = { params: Promise.resolve({ id: "rule-1" }) };
const shareParams = { params: Promise.resolve({ shareSlug: "k7f2-9qxm" }) };

function getRule() {
  return GET_RULE(new NextRequest("https://x.test/api/rules/rule-1"), params);
}

beforeEach(() => {
  getSessionUserMock.mockReset();
  getSessionUserMock.mockResolvedValue(null);
  stored = {
    id: "rule-1",
    title: "Mutual Aid Mondays",
    summary: "A grassroots community in Denver.",
    document: { sections: [] },
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-02T00:00:00Z"),
    userId: "owner-1",
    claimTokenHash: null,
    visibility: RULE_VISIBILITY.public_and_featured,
    shareSlug: "k7f2-9qxm",
    agreementRecordedAt: null,
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
    user: { id: "owner-1", email: OWNER_EMAIL },
    stakeholders: [],
  };
});

describe("owner email on a public and featured Rule", () => {
  it.each([
    ["logged out", null],
    ["logged in as someone else", { id: "other-1", email: "other@example.org" }],
  ])("leaves the field out of the Rule API when %s", async (_label, user) => {
    getSessionUserMock.mockResolvedValue(user);
    const res = await getRule();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("ownerEmail");
    expect(text).not.toContain(OWNER_EMAIL);
  });

  it("still returns it to the owner", async () => {
    getSessionUserMock.mockResolvedValue({ id: "owner-1", email: OWNER_EMAIL });
    const body = (await (await getRule()).json()) as {
      rule: { ownerEmail?: string };
      viewerIsOwner: boolean;
    };
    expect(body.viewerIsOwner).toBe(true);
    expect(body.rule.ownerEmail).toBe(OWNER_EMAIL);
  });

  it("is nowhere in the logged-out Rule list or either Rule page", async () => {
    const list = await GET_LIST(new NextRequest("https://x.test/api/rules"), undefined);
    expect(list.status).toBe(200);
    const outputs = [
      await list.text(),
      pageMarkup((await RulePage(params)) as ReactElement),
      JSON.stringify(await ruleMetadata(params)),
      pageMarkup((await SharedRulePage(shareParams)) as ReactElement),
      JSON.stringify(await sharedRuleMetadata(shareParams)),
    ];
    for (const output of outputs) {
      expect(output).toContain("Mutual Aid Mondays");
      expect(output).not.toContain(OWNER_EMAIL);
    }
  });
});
