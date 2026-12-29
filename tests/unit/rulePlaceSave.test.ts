import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { publishRule, updatePublishedRule } from "../../lib/create/api";

const LABEL = "Quillhaven, Oregon";
const PLACE = {
  id: 4711,
  label: LABEL,
  name: "Quillhaven",
  county: "Thistle County",
  state: "Oregon",
  country: "United States",
};
const OTHER = { ...PLACE, id: 4712, label: "Quillhaven, Maine" };

const owner = { id: "owner-1", email: "owner@example.org" };
const getSessionUserMock = vi.fn();
const findPlaceMock = vi.fn();
const createMock = vi.fn();
const updateMock = vi.fn();
let stored: Record<string, unknown>;

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "test-pepper-16chars",
  getRuleAdminEmails: () => [],
}));

vi.mock("../../lib/server/db", () => {
  const publishedRule = {
    findUnique: async () => stored,
    findFirst: async () => null,
    findMany: async () => [],
    create: async (args: { data: Record<string, unknown> }) => {
      createMock(args.data);
      return { ...args.data, id: "new-1" };
    },
    update: async (args: { data: Record<string, unknown> }) =>
      updateMock(args.data),
    updateMany: async (args: { data: Record<string, unknown> }) => {
      updateMock(args.data);
      return { count: 1 };
    },
    findUniqueOrThrow: async () => stored,
  };
  const prisma = {
    publishedRule,
    place: { findFirst: (args: unknown) => findPlaceMock(args) },
    $executeRaw: async () => 1,
    $queryRaw: async () => [],
    $transaction: (work: unknown[] | ((_tx: unknown) => unknown)) =>
      Array.isArray(work) ? Promise.all(work) : work(prisma),
  };
  return { prisma };
});

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  newSessionToken: () => "token",
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: async () => false,
  hashRuleClaimToken: () => "claim-hash",
  issueGuestRuleClaimCookie: async () => {},
}));

vi.mock("../../lib/server/rateLimit", async (original) => ({
  ...(await original<typeof import("../../lib/server/rateLimit")>()),
  rateLimitKey: () => ({ ok: true }),
  rateLimitHits: () => ({ ok: true }),
}));

vi.mock("../../lib/server/accountCaps", async (original) => ({
  ...(await original<typeof import("../../lib/server/accountCaps")>()),
  accountMayStartRule: async () => true,
  consumeAccountNewRule: async () => true,
}));

vi.mock("../../lib/server/uploads/copyNamedUploads", () => ({
  copyNamedUploadsForRule: async (args: { document: unknown }) => args.document,
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToRule: async () => {},
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));

import { POST } from "../../app/api/rules/route";
import { PATCH } from "../../app/api/rules/[id]/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";

const byId = { params: Promise.resolve({ id: "rule-1" }) };

function request(method: string, body?: unknown) {
  return new NextRequest("https://x.test/api/rules", {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const rule = (
  communityLocation: string | undefined,
  communityPlace?: unknown,
) => ({
  title: "Mutual Aid Mondays",
  summary: null,
  document: {
    sections: [],
    coreValues: [],
    ...(communityLocation ? { communityLocation } : {}),
  },
  communityPlace,
});

async function finish(body: unknown) {
  const res = await POST(request("POST", body), undefined);
  expect(res.status).toBe(200);
  expect(await res.text()).not.toContain("Thistle");
  return createMock.mock.calls[0][0];
}

async function edit(body: unknown) {
  expect((await PATCH(request("PATCH", body), byId)).status).toBe(200);
  return updateMock.mock.calls[0][0];
}

beforeEach(() => {
  getSessionUserMock.mockReset().mockResolvedValue(owner);
  createMock.mockReset();
  updateMock.mockReset().mockResolvedValue({});
  // As the database does: a row only when number and words belong together.
  findPlaceMock
    .mockReset()
    .mockImplementation(
      async ({ where }: { where: { id: number; label: string } }) =>
        [PLACE, OTHER].find(
          (place) => place.id === where.id && place.label === where.label,
        ) ?? null,
    );
  stored = {
    id: "rule-1",
    userId: owner.id,
    title: "Mutual Aid Mondays",
    summary: null,
    document: rule(LABEL).document,
    orgType: null,
    communityLocation: LABEL,
    communityPlace: PLACE,
    uneditedCopy: true,
    visibility: "private",
    stakeholders: [],
  };
});

describe("finishing a Rule with a place", () => {
  it.each([
    ["with an account", owner],
    ["without one", null],
  ])("keeps the picked place %s, outside the document", async (_, user) => {
    getSessionUserMock.mockResolvedValue(user);
    const saved = await finish(rule(LABEL, PLACE));
    expect(saved.communityPlace).toEqual(PLACE);
    expect(saved.communityLocation).toBe(LABEL);
    expect(saved.document).not.toHaveProperty("communityPlace");
  });

  it("keeps the place of a guest's second press", async () => {
    getSessionUserMock.mockResolvedValue(null);
    const again = {
      ...rule(OTHER.label, OTHER),
      finishId: "a".repeat(64),
      finishPressedAt: 2,
    };
    expect((await POST(request("POST", again), undefined)).status).toBe(200);
    expect(createMock).not.toHaveBeenCalled();
    expect(updateMock.mock.calls[0][0].communityPlace).toEqual(OTHER);
  });

  it.each([
    ["with an account", owner],
    ["without one", null],
  ])("takes no place inside the document %s", async (_, user) => {
    getSessionUserMock.mockResolvedValue(user);
    const { document } = rule(LABEL);
    const saved = await finish({
      ...rule(LABEL),
      document: { ...document, communityPlace: PLACE },
    });
    expect(saved.document).toEqual(document);
    expect(saved.communityPlace).toBe(Prisma.DbNull);
  });

  it("takes the names from the list, not from the page", async () => {
    const saved = await finish(
      rule(LABEL, { ...PLACE, state: "Atlantis", country: "Atlantis" }),
    );
    expect(saved.communityPlace).toEqual(PLACE);
  });

  it.each([
    ["with a number not on the list", rule(LABEL, { ...PLACE, id: 9 })],
    ["with the number of another place", rule(LABEL, { ...PLACE, id: 4712 })],
    ["with words the person changed", rule("Our valley", PLACE)],
    ["with the person's own words alone", rule("Our valley")],
    ["with a place and no words", rule(undefined, PLACE)],
    ["with a place that is not one", rule(LABEL, { id: "4711" })],
  ])("keeps no place %s, and still saves", async (_, body) => {
    const saved = await finish(body);
    expect(saved.communityPlace).toBe(Prisma.DbNull);
    expect(saved.communityLocation).toBe(
      (body.document as { communityLocation?: string }).communityLocation ??
        null,
    );
  });

  it("saves the words when the list cannot be read, and logs none of them", async () => {
    const lines: unknown[] = [];
    for (const level of ["error", "warn", "info", "log"] as const) {
      vi.spyOn(console, level).mockImplementation((...args) => {
        lines.push(...args);
      });
    }
    findPlaceMock.mockRejectedValue(new Error(`no row for ${LABEL}`));
    const saved = await finish(rule(LABEL, PLACE));
    expect(saved.communityPlace).toBe(Prisma.DbNull);
    expect(saved.communityLocation).toBe(LABEL);
    expect(lines.length).toBeGreaterThan(0);
    expect(JSON.stringify(lines)).not.toContain("Quillhaven");
    vi.restoreAllMocks();
  });
});

describe("editing a Rule with a place", () => {
  it("keeps the place, and an untouched Rule still counts as unchanged", async () => {
    const saved = await edit(rule(LABEL));
    expect(saved.communityPlace).toEqual(PLACE);
    expect(saved.uneditedCopy).toBe(true);
  });

  it("drops a place inside the document, which is no edit", async () => {
    const { document } = rule(LABEL);
    const withPlace = { ...document, communityPlace: OTHER };
    stored.document = withPlace;
    const saved = await edit({ ...rule(LABEL), document: withPlace });
    expect(saved.document).toEqual(document);
    expect(saved.communityPlace).toEqual(PLACE);
    expect(saved.uneditedCopy).toBe(true);
  });

  it("keeps the place when a newer list names it differently", async () => {
    findPlaceMock.mockResolvedValue(null);
    expect((await edit(rule(LABEL, PLACE))).communityPlace).toEqual(PLACE);
  });

  it("follows a new pick, and drops the place with the words", async () => {
    expect((await edit(rule(OTHER.label, OTHER))).communityPlace).toEqual(
      OTHER,
    );
    updateMock.mockClear();
    expect((await edit(rule("Our valley"))).communityPlace).toBe(Prisma.DbNull);
  });
});

it("goes along with the owner's own copy", async () => {
  expect((await DUPLICATE(request("POST"), byId)).status).toBe(200);
  expect(createMock.mock.calls[0][0].communityPlace).toEqual(PLACE);
});

describe("what the page sends", () => {
  const answers = {
    title: "Mutual Aid Mondays",
    communityLocation: LABEL,
    communityPlace: PLACE,
  };

  it("has the place beside the document, only while it names the words", () => {
    const built = buildPublishPayload(answers);
    expect(built).toMatchObject({ ok: true, communityPlace: PLACE });
    expect(JSON.stringify("document" in built && built.document)).not.toContain(
      "Thistle",
    );
    expect(
      buildPublishPayload({ ...answers, communityLocation: "Our valley" }),
    ).not.toHaveProperty("communityPlace");
  });

  it.each([
    ["finishing", publishRule],
    [
      "saving an edit",
      (input: Parameters<typeof publishRule>[0]) =>
        updatePublishedRule("rule-1", input),
    ],
  ])("carries it when %s", async (_, send) => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ rule: { id: "r" } })));
    await send({ title: "T", document: {}, communityPlace: PLACE });
    expect(
      JSON.parse(fetchMock.mock.calls[0][1]?.body as string),
    ).toMatchObject({ communityPlace: PLACE });
    fetchMock.mockRestore();
  });
});
