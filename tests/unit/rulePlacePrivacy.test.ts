import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ruleExportToken } from "../../lib/server/ruleExportToken";
import { buildRuleStakeholderInviteMail } from "../../lib/server/ruleStakeholderInviteMail";
import { RULE_VISIBILITY, type RuleVisibility } from "../../lib/ruleVisibility";
import { pageMarkup } from "../utils/pageMarkup";

const PEPPER = "test-pepper-16chars";
const PLACE = "Quillhaven";
const KIND = "workersCoop";
const PICKED = {
  id: 4711,
  label: PLACE,
  name: PLACE,
  county: "Thistle County",
  state: "Oregon",
  country: "United States",
};
const NAME = "Mutual Aid Mondays";

const owner = { id: "owner-1", email: "owner@example.org" };
const invited = { id: "reader-1", email: "reader@example.org" };
const stranger = { id: "other-1", email: "other@example.org" };
const admin = { id: "admin-1", email: "ops@example.org", sessionKind: "login" };

const getSessionUserMock = vi.fn();
const holdsClaimMock = vi.fn();
const updateMock = vi.fn();
const createMock = vi.fn();
const copyUploadsMock = vi.fn();
let stored: Record<string, unknown>;

const invitation = () => ({
  id: "st-1",
  invitedBy: { email: owner.email },
  rule: stored,
});

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
  getRuleAdminEmails: () => ["ops@example.org"],
}));

/** As Prisma does: only the columns a query names, or all when it names none. */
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

type Query = { select?: unknown };

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: async (args: Query) => project(stored, args.select),
      findMany: async (args: Query) => project([stored], args.select),
      create: async (args: { data: Record<string, unknown> }) => {
        createMock(args);
        return { ...args.data, id: "copy-1" };
      },
      update: (...args: unknown[]) => updateMock(...args),
    },
    ruleStakeholder: {
      findFirst: async (args: Query) => project(invitation(), args.select),
      findMany: async (args: Query) => project([invitation()], args.select),
    },
    adminRuleReadLog: { create: async () => ({}) },
    $executeRaw: async () => 1,
    $queryRaw: async () => [],
    $transaction: async (work: unknown[] | ((_tx: unknown) => unknown)) =>
      Array.isArray(work)
        ? Promise.all(work)
        : work((await import("../../lib/server/db")).prisma),
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: () => holdsClaimMock(),
}));

vi.mock("../../lib/server/uploads/copyNamedUploads", () => ({
  copyNamedUploadsForRule: async (args: { document: unknown }) => {
    copyUploadsMock(args.document);
    return args.document;
  },
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToRule: async () => {},
}));

vi.mock("../../lib/server/accountCaps", async (original) => ({
  ...(await original<typeof import("../../lib/server/accountCaps")>()),
  consumeAccountNewRule: async () => true,
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.8" }),
  cookies: async () => ({ get: () => undefined }),
}));

import { GET as LIST } from "../../app/api/rules/route";
import { GET as LIST_MINE } from "../../app/api/rules/me/route";
import { GET, PATCH } from "../../app/api/rules/[id]/route";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import InviteRulePage, {
  generateMetadata as inviteMetadata,
} from "../../app/(app)/invite/[ruleId]/page";
import RulePage, {
  generateMetadata as ruleMetadata,
} from "../../app/(marketing)/rules/[id]/page";
import SharedRulePage, {
  generateMetadata as sharedRuleMetadata,
} from "../../app/(marketing)/r/[shareSlug]/page";

const byId = { params: Promise.resolve({ id: "rule-1" }) };
const bySlug = { params: Promise.resolve({ shareSlug: "k7f2-9qxm" }) };
const invitePage = {
  params: Promise.resolve({ ruleId: "rule-1" }),
  searchParams: Promise.resolve({}),
};

function request(path = "", init?: { method: string; body?: string }) {
  return new NextRequest(`https://x.test/api/rules/rule-1${path}`, {
    headers: { "content-type": "application/json" },
    ...init,
  });
}

function exportRule(format: string, query = "") {
  return EXPORT(request(`/export/${format}${query}`), {
    params: Promise.resolve({ id: "rule-1", format }),
  });
}

/** What the page sends: its HTML, and what it hands to browser components. */
async function sent(page: Promise<unknown>) {
  const element = (await page) as ReactElement;
  return `${pageMarkup(element)}${JSON.stringify(element.props)}`;
}

function expectNeither(output: string) {
  expect(output).toContain(NAME);
  expect(output).not.toContain(PLACE);
  expect(output).not.toContain(KIND);
  expect(output).not.toContain("communityLocation");
  expect(output).not.toContain("orgType");
  expect(output).not.toContain("communityPlace");
  expect(output).not.toContain(PICKED.county);
}

beforeEach(() => {
  getSessionUserMock.mockReset().mockResolvedValue(null);
  holdsClaimMock.mockReset().mockResolvedValue(false);
  updateMock.mockReset().mockResolvedValue({});
  createMock.mockReset();
  copyUploadsMock.mockReset();
  stored = {
    id: "rule-1",
    title: NAME,
    summary: "We cook on Mondays.",
    document: {
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Solidarity", body: "Be kind." }],
        },
      ],
      howToSuggestChanges: "Email Maya",
      orgType: KIND,
      communityLocation: PLACE,
    },
    orgType: KIND,
    communityLocation: PLACE,
    communityPlace: PICKED,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-02T00:00:00Z"),
    userId: owner.id,
    claimTokenHash: null,
    visibility: RULE_VISIBILITY.public_and_featured as RuleVisibility,
    shareSlug: "k7f2-9qxm",
    exportTokenVersion: 0,
    agreementRecordedAt: null,
    agreementDate: null,
    agreementHow: null,
    agreementChanged: false,
    uneditedCopy: null,
    user: owner,
    stakeholders: [{ id: "st-1", email: invited.email, userId: invited.id }],
    _count: { stakeholders: 1 },
  };
});

describe("the place and the kind of community of a finished Rule", () => {
  it.each([
    ["logged out", null],
    ["logged in as someone else", stranger],
    ["invited", invited],
    ["a named admin", admin],
  ])("are left out of the Rule API for a reader who is %s", async (_, user) => {
    getSessionUserMock.mockResolvedValue(user);
    const res = await GET(request(), byId);
    expect(res.status).toBe(200);
    const text = await res.text();
    expectNeither(text);
    expect(text).toContain("Solidarity");
  });

  it("are left out of the invitation page, as are older words for changes", async () => {
    getSessionUserMock.mockResolvedValue(invited);
    const page = (await InviteRulePage(invitePage)) as ReactElement<{
      document: Record<string, unknown>;
    }>;
    expectNeither(JSON.stringify(page.props));
    expect(page.props.document).not.toHaveProperty("howToSuggestChanges");
    expectNeither(JSON.stringify(await inviteMetadata(invitePage)));
  });

  it("are left out of the Rule page and the shared link", async () => {
    expectNeither(await sent(RulePage(byId)));
    expectNeither(JSON.stringify(await ruleMetadata(byId)));
    expectNeither(await sent(SharedRulePage(bySlug)));
    expectNeither(JSON.stringify(await sharedRuleMetadata(bySlug)));
  });

  it("are left out of both Rule lists", async () => {
    const all = await LIST(
      new NextRequest("https://x.test/api/rules"),
      undefined,
    );
    expectNeither(await all.text());

    getSessionUserMock.mockResolvedValue(invited);
    const mine = await LIST_MINE(
      new NextRequest("https://x.test/api/rules/me"),
      undefined,
    );
    expectNeither(await mine.text());
  });

  it("are left out of a copy made by an invited person", async () => {
    getSessionUserMock.mockResolvedValue(invited);
    const res = await MAKE_COPY(
      request("/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "Tuesday Kitchen" }),
      }),
      byId,
    );
    expect(res.status).toBe(200);
    expectNeither(await res.text());
    const copy = createMock.mock.calls[0][0].data;
    expect(copy).not.toHaveProperty("communityPlace");
    expect(JSON.stringify(copy)).not.toContain(PLACE);
  });

  it.each(["md", "pdf"])("change nothing in a %s export", async (format) => {
    const download = async () => {
      const token = `?t=${ruleExportToken("rule-1", PEPPER, 0)}`;
      const res = await exportRule(format, token);
      expect(res.status).toBe(200);
      return Buffer.from(await res.arrayBuffer());
    };
    const withBoth = await download();

    const rest = { ...(stored.document as Record<string, unknown>) };
    delete rest.orgType;
    delete rest.communityLocation;
    stored.document = rest;
    const withNeither = await download();

    // A PDF carries the moment it was made, so only its size can be compared.
    expect(withBoth.length).toBe(withNeither.length);
    if (format === "md") expectNeither(withBoth.toString("utf8"));
  });

  it("are left out of the invitation email", () => {
    const mail = buildRuleStakeholderInviteMail({
      to: invited.email,
      verifyUrl: "https://communityrule.info/api/invites/verify?token=t",
      origin: "https://communityrule.info",
      communityName: NAME,
      inviterEmail: owner.email,
      agreement: { recorded: false, date: null, changed: false },
      summary: "We cook on Mondays.",
      document: stored.document as Record<string, unknown>,
    });
    expectNeither(JSON.stringify(mail));
  });
});

describe("the owner's own place and kind of community", () => {
  const guestRule = { userId: null, claimTokenHash: "claim-hash", user: null };

  it.each([
    ["with an account", owner, {}],
    [
      "who is also on their own list of invited people",
      owner,
      { stakeholders: [{ id: "st-1", email: owner.email, userId: owner.id }] },
    ],
    ["of a copy made from an invitation", owner, { uneditedCopy: false }],
    ["who has no account, in the browser that made it", null, guestRule],
  ])(
    "reach an owner %s, and stay after an edit",
    async (_, user, overrides) => {
      Object.assign(stored, overrides);
      getSessionUserMock.mockResolvedValue(user);
      holdsClaimMock.mockResolvedValue(user === null);

      const { rule, viewerIsOwner } = (await (
        await GET(request(), byId)
      ).json()) as {
        rule: { document: Record<string, unknown> };
        viewerIsOwner: boolean;
      };
      expect(viewerIsOwner).toBe(true);
      expect(rule.document).toMatchObject({
        orgType: KIND,
        communityLocation: PLACE,
      });

      const res = await PATCH(
        request("", {
          method: "PATCH",
          body: JSON.stringify({
            title: NAME,
            summary: null,
            document: { sections: [], coreValues: [] },
          }),
        }),
        byId,
      );
      expect(res.status).toBe(200);
      expect(updateMock.mock.calls[0][0].data).toMatchObject({
        orgType: KIND,
        communityLocation: PLACE,
        document: { orgType: KIND, communityLocation: PLACE },
        communityPlace: PICKED,
      });
    },
  );

  it("stay hidden from a browser that made a Rule an account now owns", async () => {
    stored.claimTokenHash = "claim-hash";
    holdsClaimMock.mockResolvedValue(true);
    expectNeither(await (await GET(request(), byId)).text());
  });
});

describe.each([
  ["alone", {}],
  [
    "beside the kind and the typed place",
    { orgType: KIND, communityLocation: PLACE },
  ],
])(
  "a picked place that a request put inside the document, %s",
  (where, rest) => {
    const expectNoPick = (value: unknown) => {
      const text = typeof value === "string" ? value : JSON.stringify(value);
      expect(text).not.toContain("communityPlace");
      expect(text).not.toContain(PICKED.county);
    };

    beforeEach(() => {
      const document = { ...(stored.document as Record<string, unknown>) };
      delete document.orgType;
      delete document.communityLocation;
      stored.document = { ...document, ...rest, communityPlace: PICKED };
    });

    it.each([
      ["logged out", null],
      ["logged in as someone else", stranger],
      ["invited", invited],
      ["a named admin", admin],
    ])("is left out for a reader who is %s", async (_reader, user) => {
      getSessionUserMock.mockResolvedValue(user);
      expectNeither(await (await GET(request(), byId)).text());
      expectNeither(await sent(SharedRulePage(bySlug)));
      // This page sends an invited person to the invitation page.
      if (user !== invited) expectNeither(await sent(RulePage(byId)));
    });

    it("is left out of the invitation page", async () => {
      getSessionUserMock.mockResolvedValue(invited);
      const page = (await InviteRulePage(invitePage)) as ReactElement;
      expectNeither(JSON.stringify(page.props));
    });

    it.each([
      ["with an account", owner],
      ["without one", null],
    ])("is left out for an owner %s, who keeps the rest", async (_o, user) => {
      if (user === null) {
        Object.assign(stored, {
          userId: null,
          claimTokenHash: "claim-hash",
          user: null,
        });
      }
      getSessionUserMock.mockResolvedValue(user);
      holdsClaimMock.mockResolvedValue(user === null);
      const body = await (await GET(request(), byId)).json();
      expect(body.viewerIsOwner).toBe(true);
      const kept = { ...(stored.document as Record<string, unknown>) };
      delete kept.communityPlace;
      delete kept.howToSuggestChanges;
      expect(body.rule.document).toEqual(kept);
      expect(kept).toMatchObject(rest);
    });

    it("is left out of a text export", async () => {
      const token = `?t=${ruleExportToken("rule-1", PEPPER, 0)}`;
      expectNeither(await (await exportRule("md", token)).text());
    });

    it("is left out of a copy made by an invited person", async () => {
      // An account may copy the same Rule once a minute.
      getSessionUserMock.mockResolvedValue({
        ...invited,
        id: `reader-${where}`,
      });
      const res = await MAKE_COPY(
        request("/make-copy", {
          method: "POST",
          body: JSON.stringify({ title: "Tuesday Kitchen" }),
        }),
        byId,
      );
      expect(res.status).toBe(200);
      expectNeither(await res.text());
      expectNoPick(createMock.mock.calls[0][0]);
      expectNoPick(copyUploadsMock.mock.calls[0][0]);
    });

    it("is left out of the document of the owner's own copy", async () => {
      getSessionUserMock.mockResolvedValue(owner);
      const res = await DUPLICATE(
        request("/duplicate", { method: "POST" }),
        byId,
      );
      expect(res.status).toBe(200);
      expectNoPick(await res.text());
      const { document } = createMock.mock.calls[0][0].data;
      expectNoPick(document);
      expect(document).toMatchObject(rest);
      // What this is given replaces the copy's document when it holds a photo.
      expect(copyUploadsMock).toHaveBeenCalledWith(document);
    });
  },
);

describe("added sections of what is not in the Rule", () => {
  const FILE = "/api/uploads/550e8400-e29b-41d4-a716-446655440001";
  const inRule = {
    ecology: [
      { kind: "text", id: "t1", blockTitle: "Who", placeholderText: "All" },
    ],
  };
  let document: Record<string, unknown>;

  const expectNoExtra = (value: unknown) => {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    expect(text).not.toContain("tools-first");
    expect(text).not.toContain(FILE);
  };

  beforeEach(() => {
    const older = {
      ...(stored.document as Record<string, unknown>),
      coreValues: [{ chipId: "ecology", label: "Ecology" }],
    };
    document = { ...older, customMethodCardFieldBlocksById: inRule };
    stored.document = {
      ...older,
      customMethodCardFieldBlocksById: {
        ...inRule,
        "tools-first": [
          { kind: "upload", id: "u1", blockTitle: "Plan", assetUrl: FILE },
        ],
      },
    };
  });

  it.each([
    ["logged out", null],
    ["logged in as someone else", stranger],
    ["invited", invited],
    ["a named admin", admin],
    ["the owner", owner],
  ])("are left out for a reader who is %s", async (_reader, user) => {
    getSessionUserMock.mockResolvedValue(user);
    const { rule } = await (await GET(request(), byId)).json();
    expect(rule.document.customMethodCardFieldBlocksById).toEqual(inRule);
    expectNoExtra(rule);
    expectNoExtra(await sent(SharedRulePage(bySlug)));
    // This page sends these two to pages of their own.
    if (user !== invited && user !== owner) {
      expectNoExtra(await sent(RulePage(byId)));
    }
  });

  it("are left out of the invitation page", async () => {
    getSessionUserMock.mockResolvedValue(invited);
    const page = (await InviteRulePage(invitePage)) as ReactElement<{
      document: Record<string, unknown>;
    }>;
    expect(page.props.document.customMethodCardFieldBlocksById).toEqual(inRule);
    expectNoExtra(page.props);
  });

  it("are left out of a text export", async () => {
    const token = `?t=${ruleExportToken("rule-1", PEPPER, 0)}`;
    expectNoExtra(await (await exportRule("md", token)).text());
  });

  it("are left out of a copy made by an invited person, files included", async () => {
    // An account may copy the same Rule once a minute.
    getSessionUserMock.mockResolvedValue({ ...invited, id: "reader-sections" });
    const res = await MAKE_COPY(
      request("/make-copy", {
        method: "POST",
        body: JSON.stringify({ title: "Tuesday Kitchen" }),
      }),
      byId,
    );
    expect(res.status).toBe(200);
    expectNoExtra(await res.text());
    const copy = createMock.mock.calls[0][0].data.document;
    expect(copy.customMethodCardFieldBlocksById).toEqual(inRule);
    expectNoExtra(copy);
    expectNoExtra(copyUploadsMock.mock.calls[0][0]);
  });

  it("are left out of the owner's own copy, files included", async () => {
    getSessionUserMock.mockResolvedValue(owner);
    const res = await DUPLICATE(
      request("/duplicate", { method: "POST" }),
      byId,
    );
    expect(res.status).toBe(200);
    expectNoExtra(await res.text());
    const copy = createMock.mock.calls[0][0].data.document;
    expect(copy.customMethodCardFieldBlocksById).toEqual(inRule);
    expect(copyUploadsMock).toHaveBeenCalledWith(copy);
  });

  it("are not stored when an old tab sends them, which is no edit", async () => {
    stored.uneditedCopy = true;
    getSessionUserMock.mockResolvedValue(owner);
    const res = await PATCH(
      request("", {
        method: "PATCH",
        body: JSON.stringify({
          title: NAME,
          summary: stored.summary,
          document: stored.document,
        }),
      }),
      byId,
    );
    expect(res.status).toBe(200);
    const { data } = updateMock.mock.calls[0][0];
    delete document.howToSuggestChanges;
    expect(data.document).toEqual(document);
    expect(data.uneditedCopy).not.toBe(false);
  });
});
