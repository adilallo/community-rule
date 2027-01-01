import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

import type { ArchivedRule } from "../../lib/archivedRule";
import {
  removeArchivedRule,
  saveArchivedRules,
} from "../../lib/server/archivedRuleStore";
import { getArchivedRule } from "../../lib/server/archivedRules";
import { prisma } from "../../lib/server/db";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const rule = (id: string, title = `Rule ${id}`): ArchivedRule => ({
  id,
  title,
  summary: "How we share the garden.",
  modules: [
    {
      name: "Council",
      kind: "structure",
      text: "Five people.",
      settings: [{ name: "Quorum", value: "3" }],
      modules: [],
    },
  ],
});
const RULES = ["1", "2", "3", "4", "5"].map((id) => rule(id));
const NOTHING = {
  added: 0,
  changed: 0,
  unchanged: 0,
  gone: 0,
  removedEarlier: 0,
};
const stored = () => prisma.archivedRule.findMany({ orderBy: { id: "asc" } });

describe.skipIf(databaseUrl === "")("the archive in the database", () => {
  beforeEach(async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.archivedRule.deleteMany(),
    );
    expect(await saveArchivedRules(prisma, RULES)).toEqual({
      ...NOTHING,
      added: 5,
    });
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await prisma.$disconnect();
  });

  it("gives back what was stored, and nothing for other numbers", async () => {
    expect(await getArchivedRule("3")).toEqual(RULES[2]);
    for (const id of ["6", "", "%00", "\u0000", "../3", "3 "]) {
      expect(await getArchivedRule(id), id).toBeNull();
    }
  });

  it("changes nothing when the same file comes again", async () => {
    const before = await stored();
    expect(await saveArchivedRules(prisma, RULES)).toEqual({
      ...NOTHING,
      unchanged: 5,
    });
    expect(await stored()).toEqual(before);
  });

  it("follows a newer file", async () => {
    const newer = [rule("2", "New name"), ...RULES.slice(2), rule("6")];
    const wanted = { added: 1, changed: 1, unchanged: 3, gone: 1 };
    const before = await stored();
    expect(await saveArchivedRules(prisma, newer, { check: true })).toEqual({
      ...NOTHING,
      ...wanted,
    });
    expect(await stored()).toEqual(before);

    expect(await saveArchivedRules(prisma, newer)).toEqual({
      ...NOTHING,
      ...wanted,
    });
    expect((await stored()).map(({ id, title }) => [id, title])).toEqual([
      ["2", "New name"],
      ["3", "Rule 3"],
      ["4", "Rule 4"],
      ["5", "Rule 5"],
      ["6", "Rule 6"],
    ]);
  });

  it("keeps a removed Rule out of every later import", async () => {
    expect(await removeArchivedRule(prisma, "3")).toBe(true);
    expect(await getArchivedRule("3")).toBeNull();
    const removed = await prisma.archivedRule.findUnique({
      where: { id: "3" },
    });
    expect(removed).toEqual({
      id: "3",
      title: "",
      summary: "",
      modules: [],
      removedAt: expect.any(Date),
    });

    for (const check of [true, false]) {
      expect(await saveArchivedRules(prisma, RULES, { check })).toEqual({
        ...NOTHING,
        unchanged: 4,
        removedEarlier: 1,
      });
    }
    // Nor does it come back after a file without it.
    await saveArchivedRules(
      prisma,
      RULES.filter(({ id }) => id !== "3"),
    );
    await saveArchivedRules(prisma, RULES);
    expect(await removeArchivedRule(prisma, "3")).toBe(false);
    expect(
      await prisma.archivedRule.findUnique({ where: { id: "3" } }),
    ).toEqual(removed);
  });

  it("keeps out a Rule that is removed before the first import", async () => {
    expect(await removeArchivedRule(prisma, "6")).toBe(false);
    expect(await saveArchivedRules(prisma, [...RULES, rule("6")])).toEqual({
      ...NOTHING,
      unchanged: 5,
      removedEarlier: 1,
    });
    expect(await getArchivedRule("6")).toBeNull();
  });

  it("refuses a much shorter file, and counts removed Rules on neither side", async () => {
    const before = await stored();
    await expect(saveArchivedRules(prisma, [])).rejects.toThrow(
      "The file has no public Rules.",
    );
    await expect(
      saveArchivedRules(prisma, RULES.slice(0, 3)),
    ).rejects.toThrow("The file has 3 Rules to show, the site 5.");
    expect(await stored()).toEqual(before);

    await removeArchivedRule(prisma, "1");
    // Four can be read. Three of them are under 80 %, also with the removed one.
    await expect(
      saveArchivedRules(prisma, RULES.slice(0, 4)),
    ).rejects.toThrow("The file has 3 Rules to show, the site 4.");
    expect(
      await saveArchivedRules(prisma, RULES.slice(0, 4), {
        allowSmaller: true,
      }),
    ).toEqual({ ...NOTHING, unchanged: 3, gone: 1, removedEarlier: 1 });
  });

  it("keeps the old ones when something goes wrong halfway", async () => {
    const before = await stored();
    await expect(
      saveArchivedRules(prisma, [
        rule("1", "New name"),
        ...RULES.slice(1),
        rule("6", "\u0000"),
      ]),
    ).rejects.toThrow();
    expect(await stored()).toEqual(before);
  });
});
