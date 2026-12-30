import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const PEPPER = "test-pepper-16chars";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();

// Prisma's engine does not see variables stubbed inside a Vitest worker thread,
// so the address goes in through the constructor.
vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}));

// A process of its own would not see the clock these tests stop.
vi.mock("../../lib/server/rulePdfProcess", async () => ({
  makeRulePdfInOwnProcess: (await import("../../lib/server/rulePdf"))
    .makeRulePdf,
}));

import type { CreateFlowState } from "../../app/(app)/create/types";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import { GET, PATCH } from "../../app/api/rules/[id]/route";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import {
  commitMethodCard,
  openMethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import { keepStoredWordsInEarlierDraft } from "../../lib/create/keepStoredWordsInEarlierDraft";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { prisma } from "../../lib/server/db";
import { getReadablePublishedRule } from "../../lib/server/publishedRules";
import {
  CHANGING,
  OLDER_LEVEL_LINES,
  RECORDS,
  STEPS_RECORD,
  changingSteps,
  decisionsDraft,
  finishedRule,
  olderDecisionsRule,
  olderFinishedRule,
  pantryDraft,
  ruleBeforePlainWords,
  type FinishedRule,
} from "../fixtures/olderFinishedRule";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const suffix = randomUUID().slice(0, 8);
const ruleId = `rule-${suffix}`;
const shareSlug = `slug-${suffix}`;
const owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
const reader = {
  id: `reader-${suffix}`,
  email: `reader-${suffix}@example.org`,
};
const older = olderFinishedRule();
const agreement = {
  agreementRecordedAt: new Date("2026-11-02T12:00:00.000Z"),
  agreementDate: "1 November 2026",
  agreementHow: "At our yearly meeting",
};

function ruleRow(
  rule: FinishedRule,
  id: string,
  more: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
): Prisma.PublishedRuleUncheckedCreateInput {
  return {
    id,
    userId: owner.id,
    title: rule.title,
    summary: rule.summary,
    document: rule.document as Prisma.InputJsonValue,
    ...agreement,
    ...more,
  };
}

/** Read by link, and by one person who was invited. */
function sharedWithReader(
  slug: string,
): Partial<Prisma.PublishedRuleUncheckedCreateInput> {
  return {
    visibility: "shared_by_link",
    shareSlug: slug,
    stakeholders: {
      create: {
        email: reader.email,
        userId: reader.id,
        acceptedAt: new Date(),
      },
    },
  };
}

/** False after a refusal, so the cleanup leaves that database alone too. */
let peopleStored = false;

async function storePeopleAndRule(client: PrismaClient, url: string) {
  await onThrowawayDatabase(client, url, async (tx) => {
    await tx.user.createMany({ data: [owner, reader] });
    await tx.publishedRule.create({
      data: ruleRow(older, ruleId, sharedWithReader(shareSlug)),
    });
  });
  peopleStored = true;
}

/** Their Rules go with them. */
async function removePeople(client: PrismaClient, url: string) {
  if (!peopleStored) return;
  await onThrowawayDatabase(client, url, (tx) =>
    tx.user.deleteMany({ where: { id: { in: [owner.id, reader.id] } } }),
  );
  peopleStored = false;
}

describe("Setting up on a database that is not a throwaway one", () => {
  it.each([
    ["the development port", "postgresql://127.0.0.1:5432/made_up"],
    ["another machine", "postgresql://db.example.org:5650/made_up"],
    ["another database", "postgresql://127.0.0.1:5650/made_up"],
  ])("writes and deletes nothing on %s", async (_name, url) => {
    const write = vi.fn();
    const tables = {
      $queryRaw: async () => [{ name: "something_else" }],
      user: { createMany: write, deleteMany: write },
      publishedRule: { create: write },
    };
    const client = {
      ...tables,
      $transaction: (work: (_tx: typeof tables) => unknown) => work(tables),
    } as unknown as PrismaClient;

    await expect(storePeopleAndRule(client, url)).rejects.toThrow(
      "throwaway database",
    );
    await removePeople(client, url);
    expect(write).not.toHaveBeenCalled();
  });
});

/**
 * People agreed to the words a Rule had on the day it names, so these save
 * through the route and read the row back. Use a throwaway database. Skipped
 * unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Saving a Rule people agreed to", () => {
  const params = (id: string) => ({ params: Promise.resolve({ id }) });

  function storedRow(id = ruleId) {
    return prisma.publishedRule.findUniqueOrThrow({ where: { id } });
  }

  async function storeRule(
    rule: FinishedRule,
    id: string,
    more?: Partial<Prisma.PublishedRuleUncheckedCreateInput>,
  ) {
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.create({ data: ruleRow(rule, id, more) }),
    );
  }

  async function openAsOwner(
    id: string,
    user = owner,
  ): Promise<CreateFlowState> {
    getSessionUserMock.mockResolvedValue(user);
    const res = await GET(
      new NextRequest(`https://x.test/api/rules/${id}`),
      params(id),
    );
    expect(res.status).toBe(200);
    return createFlowStateFromPublishedRule(
      (await res.json()).rule,
    ) as CreateFlowState;
  }

  async function save(id: string, state: CreateFlowState, user = owner) {
    getSessionUserMock.mockResolvedValue(user);
    const { title, summary, document } = finishedRule(state);
    const res = await PATCH(
      new NextRequest(`https://x.test/api/rules/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          ...(summary ? { summary } : {}),
          document,
        }),
      }),
      params(id),
    );
    expect(res.status).toBe(200);
  }

  async function copyAsReader(id: string): Promise<string> {
    getSessionUserMock.mockResolvedValue(reader);
    const res = await MAKE_COPY(
      new NextRequest(`https://x.test/api/rules/${id}/make-copy`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Elm Street Pantry" }),
      }),
      params(id),
    );
    expect(res.status).toBe(200);
    return ((await res.json()).rule as { id: string }).id;
  }

  async function download(id: string, format: "md" | "pdf") {
    getSessionUserMock.mockResolvedValue(owner);
    const res = await EXPORT(
      new NextRequest(`https://x.test/api/rules/${id}/export/${format}`),
      { params: Promise.resolve({ id, format }) },
    );
    expect(res.status).toBe(200);
    return Buffer.from(await res.arrayBuffer()).toString(
      format === "md" ? "utf8" : "latin1",
    );
  }

  async function pageFor(
    user: typeof reader | null,
    idOrSlug: string,
    viaShareSlug: boolean,
  ) {
    const readable = await getReadablePublishedRule({
      idOrSlug,
      user: user as never,
      viaShareSlug,
      requestPath: `/rules/${idOrSlug}`,
    });
    expect(readable).not.toBeNull();
    const { rule, agreement: agreed } = readable!;
    return {
      title: rule.title,
      summary: rule.summary,
      sections: parsePublishedDocumentForCommunityRuleDisplay(rule.document),
      agreed,
    };
  }

  /** Every way a Rule can be read. */
  async function readEverywhere(id = ruleId, slug = shareSlug) {
    return {
      owner: await pageFor(owner as typeof reader, id, false),
      invited: await pageFor(reader, id, false),
      sharedLink: await pageFor(null, slug, true),
      markdown: await download(id, "md"),
      pdf: await download(id, "pdf"),
    };
  }

  beforeEach(async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", PEPPER);
    // A PDF names the second it was made.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-01T12:00Z") });
    await storePeopleAndRule(prisma, databaseUrl);
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await removePeople(prisma, databaseUrl);
  });

  afterAll(() => prisma.$disconnect());

  it("changes no word, day or mark when nothing was changed", async () => {
    const before = await storedRow();
    const readBefore = await readEverywhere();
    expect(readBefore.markdown).toContain("1 November 2026");

    for (let time = 0; time < 2; time++) {
      await save(ruleId, await openAsOwner(ruleId));
      const { updatedAt: _after, ...row } = await storedRow();
      const { updatedAt: _before, ...rowBefore } = before;
      expect(row).toEqual(rowBefore);
    }
    expect(await readEverywhere()).toEqual(readBefore);
  });

  describe.each([0, 1])(
    "with the level lines, steps and a name from %i changes before today's",
    (generation) => {
      const id = `decisions-${generation}-${suffix}`;
      const slug = `decisions-slug-${generation}-${suffix}`;
      const rule = olderDecisionsRule(generation);

      beforeEach(() => storeRule(rule, id, sharedWithReader(slug)));

      it("changes none of them when nothing was changed", async () => {
        const before = await readEverywhere(id, slug);
        for (const words of [
          ...Object.values(OLDER_LEVEL_LINES),
          changingSteps(rule),
          "Decision speeds",
        ]) {
          expect(before.markdown).toContain(words);
        }

        await save(id, await openAsOwner(id));
        const row = await storedRow(id);
        expect(row).toMatchObject(agreement);
        expect(await readEverywhere(id, slug)).toEqual(before);

        // The next save starts from the agreement's new id.
        await save(id, await openAsOwner(id));
        expect((await storedRow(id)).document).toEqual(row.document);
      });

      it("changes none of them in a copy its owner made", async () => {
        const copyId = `decisions-copy-${generation}-${suffix}`;
        const document = stripCopiedRuleDocument(rule.document);
        await storeRule({ ...rule, document }, copyId, { uneditedCopy: true });
        const before = await download(copyId, "md");
        expect(before).toContain("Decision speeds");

        await save(copyId, await openAsOwner(copyId));
        expect(await download(copyId, "md")).toBe(before);
        expect((await storedRow(copyId)).uneditedCopy).toBe(true);
      });

      it("changes none of them in a copy a reader made", async () => {
        const copyId = await copyAsReader(id);
        const before = await pageFor(reader, copyId, false);
        const words = JSON.stringify(before.sections);
        expect(words).toContain("Decision speeds");
        expect(words).toContain(changingSteps(rule));

        await save(copyId, await openAsOwner(copyId, reader), reader);
        expect((await pageFor(reader, copyId, false)).sections).toEqual(
          before.sections,
        );
        expect((await storedRow(copyId)).uneditedCopy).toBe(true);
      });
    },
  );

  it.each([
    ["the whole steps of Changing this Rule", older],
    ["a share in numbers", olderDecisionsRule(0)],
    ["our supermajority share", olderDecisionsRule(1)],
    [
      "the words before the plain ones",
      ruleBeforePlainWords({ ...pantryDraft(), ...decisionsDraft() }),
    ],
  ])(
    "keeps the words when a draft opened before this is saved: %s",
    async (_name, rule) => {
      const draftId = `draft-${suffix}`;
      await storeRule(rule, draftId);
      const before = await pageFor(owner as typeof reader, draftId, false);
      const stored = { ...rule, id: draftId };
      const draft = createFlowStateOpenedWithTodaysWords(
        stored,
      ) as CreateFlowState;
      await save(draftId, {
        ...draft,
        ...keepStoredWordsInEarlierDraft(draft, stored),
      });
      expect(await pageFor(owner as typeof reader, draftId, false)).toEqual(
        before,
      );
      expect(await storedRow(draftId)).toMatchObject(agreement);
    },
  );

  it("changes only the agreement that was edited", async () => {
    const readBefore = await readEverywhere();
    const state = await openAsOwner(ruleId);
    const copy = openMethodCardWorkingCopy(state, "communication", RECORDS);
    await save(ruleId, {
      ...state,
      ...commitMethodCard(state, { ...copy, summary: "Our green binder." }),
    });

    const row = await storedRow();
    expect(row).toMatchObject(agreement);
    const rule = { ...older, document: row.document } as FinishedRule;
    const { communication: edited, ...others } = rule.document
      .methodSelections as Record<string, unknown>;
    const { communication: old, ...othersBefore } = older.document
      .methodSelections as Record<string, unknown>;
    expect(edited).not.toEqual(old);
    expect(others).toEqual(othersBefore);
    expect(rule.document).not.toHaveProperty(STEPS_RECORD);

    const read = await readEverywhere();
    for (const view of ["owner", "invited", "sharedLink"] as const) {
      const without = (page: (typeof read)[typeof view]) =>
        page.sections.map(({ categoryName, entries }) => [
          categoryName,
          entries.filter(({ title }) => title !== "Shared records"),
        ]);
      expect(without(read[view]), view).toEqual(without(readBefore[view]));
      expect(read[view].agreed, view).toEqual({
        ...readBefore[view].agreed,
        changed: true,
      });
    }
    expect(read.markdown).toContain("Our green binder.");
    expect(read.markdown).toContain(changingSteps(older));
  });

  it("keeps the words of a copy its owner made", async () => {
    const copyId = `copy-${suffix}`;
    const document = stripCopiedRuleDocument(older.document);
    await storeRule({ ...older, document }, copyId, { uneditedCopy: true });
    await save(copyId, await openAsOwner(copyId));

    const row = await storedRow(copyId);
    const { surfaceColor: _color, ...saved } = row.document as Record<
      string,
      unknown
    >;
    expect(saved).toEqual(document);
    expect(row).toMatchObject({ ...agreement, uneditedCopy: true });
  });

  it("keeps the words of a copy a reader made", async () => {
    const id = await copyAsReader(ruleId);
    const before = await storedRow(id);
    await save(id, await openAsOwner(id, reader), reader);

    const row = await storedRow(id);
    // The stand-in overview, which no reader sees, follows the missing summary.
    const words = ({ document }: { document: unknown }) => [
      (document as FinishedRule["document"]).methodSelections,
      parsePublishedDocumentForCommunityRuleDisplay(document),
    ];
    expect(words(row)).toEqual(words(before));
    expect(row.uneditedCopy).toBe(true);
    expect(
      changingSteps({ ...older, document: row.document } as FinishedRule),
    ).toBe(changingSteps(older));
  });

  it("still settles a new Rule, and settles it again on later saves", async () => {
    const newId = `new-${suffix}`;
    const settled = finishedRule(pantryDraft());
    await storeRule(settled, newId);
    await save(newId, await openAsOwner(newId));
    expect((await storedRow(newId)).document).toEqual(settled.document);
    expect(changingSteps(settled)).not.toBe(changingSteps(older));

    const state = await openAsOwner(newId);
    await save(newId, { ...state, selectedDecisionApproachIds: [CHANGING] });
    const alone = {
      ...settled,
      document: (await storedRow(newId)).document,
    } as FinishedRule;
    expect(changingSteps(alone)).not.toBe(changingSteps(settled));
    expect(changingSteps(alone)).not.toContain("If our Rule");
  });
});
