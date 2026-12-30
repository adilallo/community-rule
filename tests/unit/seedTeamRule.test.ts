import { beforeEach, describe, expect, it, vi } from "vitest";
import { publishedRuleAnalyticsFromDocument } from "../../lib/create/publishedRuleAnalytics";
import {
  TEAM_RULE_DRAFT_TITLE,
  TEAM_RULE_SECTIONS,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

const findManyMock = vi.fn();
const updateManyMock = vi.fn();
const createMock = vi.fn();
const mayWrite = {
  userId: null,
  deletingSince: null,
  OR: [{ seeded: true }, { claimTokenHash: null }],
};
const homeFindFirst = vi.hoisted(() => vi.fn());
vi.mock("../../lib/server/db", () => ({
  prisma: { publishedRule: { findFirst: homeFindFirst } },
}));
vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured: () => true }));

import { loadStoredTeamRuleSections } from "../../lib/server/teamRule";
import { seedTeamRule } from "../../prisma/seed/teamRule";

function prismaStub() {
  return {
    publishedRule: {
      findMany: findManyMock,
      updateMany: updateManyMock,
      create: createMock,
    },
  };
}

function staleRow(
  id: string,
  title: string,
  visibility: string = RULE_VISIBILITY.private,
) {
  return {
    id,
    title,
    summary: "September draft",
    document: { stale: true },
    visibility,
    communityLocation: null,
    orgType: null,
  };
}

beforeEach(() => {
  findManyMock.mockReset();
  updateManyMock.mockReset();
  createMock.mockReset();
  updateManyMock.mockResolvedValue({ count: 1 });
});

describe("seedTeamRule", () => {
  it("replaces the old draft row in place, including the document", async () => {
    const adopted = buildAdoptedTeamRule();
    findManyMock.mockResolvedValueOnce([
      staleRow("draft-1", TEAM_RULE_DRAFT_TITLE),
    ]);

    const result = await seedTeamRule(prismaStub() as never);

    expect(result).toEqual({
      action: "updated",
      id: "draft-1",
      title: TEAM_RULE_TITLE,
    });
    expect(findManyMock).toHaveBeenCalledWith({
      where: {
        title: { in: [TEAM_RULE_DRAFT_TITLE, TEAM_RULE_TITLE] },
        ...mayWrite,
      },
      orderBy: [{ seeded: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        title: true,
        summary: true,
        document: true,
        visibility: true,
        communityLocation: true,
        orgType: true,
        seeded: true,
        claimTokenHash: true,
      },
    });
    expect(updateManyMock).toHaveBeenCalledTimes(1);
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: "draft-1", ...mayWrite },
      data: {
        title: adopted.title,
        summary: adopted.summary,
        document: adopted.document,
        visibility: RULE_VISIBILITY.public_and_featured,
        ...publishedRuleAnalyticsFromDocument(adopted.document),
        seeded: true,
        claimTokenHash: null,
      },
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("updates an already-renamed adopted row", async () => {
    findManyMock.mockResolvedValueOnce([
      staleRow("adopted-1", TEAM_RULE_TITLE),
    ]);

    const result = await seedTeamRule(prismaStub() as never);

    expect(result.action).toBe("updated");
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "adopted-1", ...mayWrite } }),
    );
  });

  it("creates the adopted Rule when neither row exists", async () => {
    const adopted = buildAdoptedTeamRule();
    findManyMock.mockResolvedValueOnce([]);
    createMock.mockResolvedValueOnce({
      id: "new-1",
      title: TEAM_RULE_TITLE,
    });

    const result = await seedTeamRule(prismaStub() as never);

    expect(result).toEqual({
      action: "created",
      id: "new-1",
      title: TEAM_RULE_TITLE,
    });
    expect(createMock).toHaveBeenCalledWith({
      data: {
        userId: null,
        title: adopted.title,
        summary: adopted.summary,
        document: adopted.document,
        visibility: RULE_VISIBILITY.public_and_featured,
        ...publishedRuleAnalyticsFromDocument(adopted.document),
        seeded: true,
        claimTokenHash: null,
      },
      select: { id: true, title: true },
    });
  });

  it("unpublishes a second featured row instead of leaving its document public", async () => {
    findManyMock.mockResolvedValueOnce([
      staleRow(
        "adopted-1",
        TEAM_RULE_TITLE,
        RULE_VISIBILITY.public_and_featured,
      ),
      staleRow("draft-1", TEAM_RULE_DRAFT_TITLE),
    ]);

    const result = await seedTeamRule(prismaStub() as never);

    expect(result).toEqual({
      action: "updated",
      id: "draft-1",
      title: TEAM_RULE_TITLE,
    });
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "draft-1", ...mayWrite } }),
    );
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: { in: ["adopted-1"] }, ...mayWrite },
      data: { visibility: RULE_VISIBILITY.private },
    });
  });

  it("rewrites a stored Rule when only one part's text differs", async () => {
    const adopted = buildAdoptedTeamRule();
    const document = structuredClone(adopted.document) as {
      sections: Array<{ entries: Array<{ body: string }> }>;
    };
    document.sections[0]!.entries[0]!.body = "";
    findManyMock.mockResolvedValueOnce([
      {
        id: "adopted-1",
        title: adopted.title,
        summary: adopted.summary,
        document,
        visibility: RULE_VISIBILITY.public_and_featured,
        communityLocation: null,
        orgType: null,
        seeded: true,
        claimTokenHash: null,
      },
    ]);

    const result = await seedTeamRule(prismaStub() as never);

    expect(result.action).toBe("updated");
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ document: adopted.document }),
      }),
    );
  });

  it("does not rewrite a row that already matches the adopted Rule", async () => {
    const adopted = buildAdoptedTeamRule();
    const analytics = publishedRuleAnalyticsFromDocument(adopted.document);
    findManyMock.mockResolvedValueOnce([
      {
        id: "adopted-1",
        title: adopted.title,
        summary: adopted.summary,
        document: adopted.document,
        visibility: RULE_VISIBILITY.public_and_featured,
        communityLocation: analytics.communityLocation,
        orgType: analytics.orgType,
        seeded: true,
        claimTokenHash: null,
      },
    ]);

    const result = await seedTeamRule(prismaStub() as never);

    expect(result.action).toBe("unchanged");
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not count an extra row it lost as a change", async () => {
    const adopted = buildAdoptedTeamRule();
    const current = {
      ...staleRow(
        "adopted-1",
        TEAM_RULE_TITLE,
        RULE_VISIBILITY.public_and_featured,
      ),
      summary: adopted.summary,
      document: adopted.document,
      seeded: true,
      claimTokenHash: null,
    };
    findManyMock.mockResolvedValueOnce([
      current,
      { ...current, id: "adopted-2" },
    ]);
    updateManyMock.mockResolvedValueOnce({ count: 0 });

    const result = await seedTeamRule(prismaStub() as never);

    expect(result).toMatchObject({ action: "unchanged", id: "adopted-1" });
    expect(updateManyMock).toHaveBeenCalledOnce();
  });

  it("stops after three lost rows and names none of them", async () => {
    findManyMock.mockResolvedValue([
      staleRow("draft-1", TEAM_RULE_DRAFT_TITLE),
    ]);
    updateManyMock.mockResolvedValue({ count: 0 });

    await expect(seedTeamRule(prismaStub() as never)).rejects.toThrow(
      "changed hands 3 times",
    );
    expect(findManyMock).toHaveBeenCalledTimes(3);
    expect(createMock).not.toHaveBeenCalled();
  });

  describe("against stored rows", () => {
    type Row = {
      id: string;
      title: string;
      userId: string | null;
      summary: string | null;
      document: unknown;
      visibility: string;
      communityLocation: string | null;
      orgType: string | null;
      seeded: boolean;
      claimTokenHash: string | null;
      deletingSince: Date | null;
      createdAt: number;
    };

    let stored: Row[];

    function row(over: Partial<Row> & { id: string }): Row {
      return {
        title: TEAM_RULE_TITLE,
        userId: null,
        summary: "Ours",
        document: { sections: [] },
        visibility: RULE_VISIBILITY.public_and_featured,
        communityLocation: null,
        orgType: null,
        seeded: false,
        claimTokenHash: null,
        deletingSince: null,
        createdAt: 1,
        ...over,
      };
    }

    /** Applies the seed's own conditions, so a looser one would reach other rows. */
    function matches(each: Row, where: Record<string, unknown>): boolean {
      return Object.entries(where).every(([key, wanted]) => {
        if (key === "OR") {
          return (wanted as Record<string, unknown>[]).some((either) =>
            matches(each, either),
          );
        }
        const value = each[key as keyof Row];
        const list = (wanted as { in?: unknown[] } | null)?.in;
        return list ? list.includes(value) : value === wanted;
      });
    }

    function store(rows: Row[]) {
      stored = structuredClone(rows);
      findManyMock.mockImplementation(async ({ where }) =>
        stored
          .filter((each) => matches(each, where))
          .sort(
            (a, b) =>
              Number(b.seeded) - Number(a.seeded) || a.createdAt - b.createdAt,
          )
          .map((each) => ({ ...each })),
      );
      updateManyMock.mockImplementation(async ({ where, data }) => {
        const hit = stored.filter((each) => matches(each, where));
        hit.forEach((each) => Object.assign(each, data));
        return { count: hit.length };
      });
      createMock.mockImplementation(async ({ data }) => {
        const made = {
          id: "made-by-seed",
          deletingSince: null,
          createdAt: 99,
          ...data,
        };
        stored.push(made);
        return made;
      });
    }

    const byId = (id: string) => stored.find((each) => each.id === id);

    /** Lets someone take a row just before each of the seed's writes, in order. */
    function takeBeforeWrites(...ids: string[]) {
      const write = updateManyMock.getMockImplementation()!;
      updateManyMock.mockImplementation(async (args) => {
        const id = ids.shift();
        if (id) {
          Object.assign(byId(id)!, { userId: "member", claimTokenHash: null });
        }
        return write(args);
      });
    }

    async function expectHomeToFindOnly(id: string) {
      let found: Row[] = [];
      homeFindFirst.mockImplementation(async ({ where }) => {
        found = stored.filter((each) =>
          Object.entries(where).every(
            ([key, value]) => each[key as keyof Row] === value,
          ),
        );
        return found[0] ?? null;
      });
      expect(await loadStoredTeamRuleSections()).toEqual(TEAM_RULE_SECTIONS);
      expect(found.map((each) => each.id)).toEqual([id]);
    }

    async function expectSecondRunToChangeNothing() {
      const before = structuredClone(stored);
      for (const mock of [updateManyMock, createMock]) {
        mock.mockClear();
      }
      const again = await seedTeamRule(prismaStub() as never);
      expect(again.action).toBe("unchanged");
      expect(updateManyMock).not.toHaveBeenCalled();
      expect(createMock).not.toHaveBeenCalled();
      expect(stored).toEqual(before);
    }

    it.each([
      ["a member's Rule", TEAM_RULE_TITLE, { userId: "member-1" }],
      ["a member's Rule", TEAM_RULE_DRAFT_TITLE, { userId: "member-1" }],
      [
        "a member's Rule marked seeded",
        TEAM_RULE_TITLE,
        { userId: "member-1", seeded: true },
      ],
      [
        "a guest's claimable Rule",
        TEAM_RULE_TITLE,
        { claimTokenHash: "a-guest-browser" },
      ],
      [
        "a guest's claimable Rule",
        TEAM_RULE_DRAFT_TITLE,
        { claimTokenHash: "a-guest-browser" },
      ],
      [
        "a Rule being deleted",
        TEAM_RULE_TITLE,
        {
          deletingSince: new Date(),
          seeded: true,
          visibility: RULE_VISIBILITY.private,
        },
      ],
    ])(
      "leaves %s named %s alone and makes its own row",
      async (_who, title, over) => {
        const theirs = row({ id: "theirs", title, ...over });
        store([theirs]);

        const result = await seedTeamRule(prismaStub() as never);

        expect(result).toMatchObject({ action: "created", id: "made-by-seed" });
        expect(byId("theirs")).toEqual(theirs);
        expect(byId("made-by-seed")).toMatchObject({
          userId: null,
          seeded: true,
          claimTokenHash: null,
        });
        await expectHomeToFindOnly("made-by-seed");
        await expectSecondRunToChangeNothing();
      },
    );

    it("writes the seeded row over an older draft that is not seeded", async () => {
      store([
        row({ id: "older", title: TEAM_RULE_DRAFT_TITLE, createdAt: 1 }),
        row({ id: "team", seeded: true, createdAt: 2 }),
      ]);

      const result = await seedTeamRule(prismaStub() as never);

      expect(result).toMatchObject({ action: "updated", id: "team" });
      expect(byId("team")!.document).toEqual(buildAdoptedTeamRule().document);
      expect(byId("older")).toMatchObject({
        title: TEAM_RULE_DRAFT_TITLE,
        document: { sections: [] },
        visibility: RULE_VISIBILITY.private,
      });
      await expectHomeToFindOnly("team");
      await expectSecondRunToChangeNothing();
    });

    it("clears a browser's claim on the seeded row", async () => {
      const adopted = buildAdoptedTeamRule();
      store([
        row({
          id: "team",
          summary: adopted.summary,
          document: adopted.document,
          ...publishedRuleAnalyticsFromDocument(adopted.document),
          seeded: true,
          claimTokenHash: "the-first-browser",
        }),
      ]);

      const result = await seedTeamRule(prismaStub() as never);

      expect(result).toMatchObject({ action: "updated", id: "team" });
      expect(byId("team")!.claimTokenHash).toBeNull();
      await expectHomeToFindOnly("team");
      await expectSecondRunToChangeNothing();
    });

    it("keeps to one of two seeded rows from one run to the next", async () => {
      store([
        row({ id: "first", seeded: true, createdAt: 1 }),
        row({
          id: "second",
          title: TEAM_RULE_DRAFT_TITLE,
          seeded: true,
          createdAt: 2,
        }),
      ]);

      await seedTeamRule(prismaStub() as never);

      expect(
        stored
          .filter(
            (each) => each.visibility === RULE_VISIBILITY.public_and_featured,
          )
          .map((each) => each.id),
      ).toEqual(["first"]);
      await expectHomeToFindOnly("first");
      await expectSecondRunToChangeNothing();
    });

    it("makes its own row when the seeded one gets an owner before the write", async () => {
      store([row({ id: "team", seeded: true, claimTokenHash: "a-browser" })]);
      takeBeforeWrites("team");

      const result = await seedTeamRule(prismaStub() as never);

      expect(result).toMatchObject({ action: "created", id: "made-by-seed" });
      expect(findManyMock).toHaveBeenCalledTimes(2);
      expect(byId("team")).toMatchObject({
        userId: "member",
        summary: "Ours",
        document: { sections: [] },
      });
      await expectHomeToFindOnly("made-by-seed");
      await expectSecondRunToChangeNothing();
    });

    it("takes the next row when the chosen one gets an owner", async () => {
      store([
        row({ id: "first", seeded: true, claimTokenHash: "a-browser" }),
        row({ id: "second", title: TEAM_RULE_DRAFT_TITLE, createdAt: 2 }),
      ]);
      takeBeforeWrites("first");

      const result = await seedTeamRule(prismaStub() as never);

      expect(result).toMatchObject({ action: "updated", id: "second" });
      expect(createMock).not.toHaveBeenCalled();
      expect(byId("first")).toMatchObject({
        userId: "member",
        summary: "Ours",
      });
    });

    it("does not hide or count an extra row that gets an owner before the write", async () => {
      store([]);
      await seedTeamRule(prismaStub() as never);
      stored.push(
        row({
          id: "extra",
          seeded: true,
          claimTokenHash: "a-browser",
          createdAt: 100,
        }),
      );
      takeBeforeWrites("extra");

      const result = await seedTeamRule(prismaStub() as never);

      expect(result).toMatchObject({ action: "unchanged", id: "made-by-seed" });
      expect(byId("extra")).toMatchObject({
        userId: "member",
        visibility: RULE_VISIBILITY.public_and_featured,
      });
    });

    it("stops after three lost rows and names none of them", async () => {
      const ids = ["one", "two", "three", "four"];
      store(
        ids.map((id, createdAt) =>
          row({ id, createdAt, seeded: true, claimTokenHash: id }),
        ),
      );
      takeBeforeWrites("one", "two", "three");

      await expect(seedTeamRule(prismaStub() as never)).rejects.toThrow(
        "changed hands 3 times",
      );
      expect(byId("four")).toMatchObject({ userId: null, summary: "Ours" });
      expect(createMock).not.toHaveBeenCalled();
    });
  });
});
