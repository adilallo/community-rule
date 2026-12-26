import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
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

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();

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
  newSessionToken: () => randomUUID(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));

import { prisma } from "../../lib/server/db";
import { POST } from "../../app/api/rules/route";
import { PATCH } from "../../app/api/rules/[id]/route";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const PICKED = {
  id: 4711,
  label: "Quillhaven, Oregon",
  name: "Quillhaven",
  county: "Thistle County",
  state: "Oregon",
  country: "United States",
};

/**
 * What a finished Rule's row holds when a request puts a place in its document.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "A place in the document on Postgres",
  () => {
    let owner: { id: string; email: string };
    let title: string;

    const send = (method: string, document: Prisma.JsonObject) =>
      new NextRequest("https://x.test/api/rules", {
        method,
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": randomUUID(),
        },
        body: JSON.stringify({ title, summary: null, document }),
      });
    const rows = () => prisma.publishedRule.findMany({ where: { title } });

    beforeEach(async () => {
      vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
      vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
      const suffix = randomUUID().slice(0, 8);
      owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
      title = `Fern Street Pantry ${suffix}`;
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.user.create({ data: owner }),
      );
      getSessionUserMock.mockReset().mockResolvedValue(owner);
    });

    afterEach(async () => {
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({ where: { title } });
        await tx.user.deleteMany({ where: { id: owner.id } });
      });
      vi.unstubAllEnvs();
    });

    afterAll(() => prisma.$disconnect());

    describe.each<[string, Prisma.JsonObject]>([
      ["alone", { sections: [] }],
      [
        "beside the kind and the typed place",
        {
          sections: [],
          orgType: "workersCoop",
          communityLocation: PICKED.label,
        },
      ],
    ])("sent %s", (_, document) => {
      const withPlace = { ...document, communityPlace: PICKED };

      it.each([
        ["an account", true],
        ["no account", false],
      ])("is not stored when finishing with %s", async (_name, loggedIn) => {
        if (!loggedIn) getSessionUserMock.mockResolvedValue(null);
        const res = await POST(send("POST", withPlace), undefined);
        expect(res.status).toBe(200);
        const [row, ...more] = await rows();
        expect(more).toEqual([]);
        expect(row.document).toEqual(document);
        expect(row.communityPlace).toBeNull();
      });

      it("is not stored by an edit, which also clears an older one", async () => {
        const { id } = await prisma.publishedRule.create({
          data: {
            userId: owner.id,
            title,
            document: withPlace,
            uneditedCopy: true,
          },
        });
        const context = { params: Promise.resolve({ id }) };
        expect((await PATCH(send("PATCH", withPlace), context)).status).toBe(
          200,
        );
        const [row] = await rows();
        expect(row.document).toEqual(document);
        expect(row.communityPlace).toBeNull();
        expect(row.uneditedCopy).toBe(true);
      });

      it("does not make a second Rule of one that already holds it", async () => {
        const { id } = await prisma.publishedRule.create({
          data: { userId: owner.id, title, document: withPlace },
        });
        const res = await POST(send("POST", document), undefined);
        expect((await res.json()).rule.id).toBe(id);
        expect(await rows()).toHaveLength(1);
      });
    });
  },
);
