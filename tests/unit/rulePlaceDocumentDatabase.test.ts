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
const PEPPER = "test-pepper-16chars";
/** One browser: every cookie the server sets comes back with the next request. */
const jar = new Map<string, string>();

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

import type { ReactElement } from "react";
import InvitedPage from "../../app/(app)/invite/[ruleId]/page";
import { POST as ACCEPT_INVITATION } from "../../app/api/invites/rule-stakeholder/verify/route";
import { POST } from "../../app/api/rules/route";
import { GET, PATCH } from "../../app/api/rules/[id]/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import {
  createSessionForUser,
  getInviteSession,
  setSessionCookie,
} from "../../lib/server/session";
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
 * What a finished Rule's row holds when a request puts a place in its document,
 * and what an opened invitation shows of a row that already holds one.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "A place in the document on Postgres",
  () => {
    let owner: { id: string; email: string };
    let title: string;
    let suffix: string;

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
      vi.stubEnv("SESSION_SECRET", PEPPER);
      suffix = randomUUID().slice(0, 8);
      owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
      title = `Fern Street Pantry ${suffix}`;
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.user.create({ data: owner }),
      );
      jar.clear();
      const { token, expiresAt } = await createSessionForUser(owner.id);
      await setSessionCookie(token, expiresAt);
    });

    afterEach(async () => {
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({
          where: { title: { contains: suffix } },
        });
        await tx.user.deleteMany({ where: { email: { contains: suffix } } });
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
        if (!loggedIn) jar.clear();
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

      it("is not shown by an opened invitation, nor stored with its copy", async () => {
        const token = `invite-${randomUUID()}`;
        const { id } = await prisma.publishedRule.create({
          data: {
            userId: owner.id,
            title,
            document: withPlace,
            stakeholders: {
              create: {
                email: `reader-${suffix}@example.org`,
                inviteTokenHash: hashSessionToken(token, PEPPER),
                inviteExpiresAt: new Date(Date.now() + 60_000),
              },
            },
          },
        });
        const post = (path: string, body?: unknown) =>
          new NextRequest(`https://x.test${path}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            ...(body ? { body: JSON.stringify(body) } : {}),
          });
        jar.clear();
        await ACCEPT_INVITATION(
          post(`/api/invites/rule-stakeholder/verify?token=${token}`),
        );
        expect((await getInviteSession())?.ruleIds).toEqual([id]);

        const context = { params: Promise.resolve({ id }) };
        const read = await GET(
          new NextRequest(`https://x.test/api/rules/${id}`),
          context,
        );
        expect(read.status).toBe(200);
        expect((await read.json()).rule.document).toEqual({ sections: [] });
        const page = (await InvitedPage({
          params: Promise.resolve({ ruleId: id }),
          searchParams: Promise.resolve({}),
        })) as ReactElement<{ document: unknown }>;
        expect(page.props.document).toEqual({ sections: [] });

        const copied = await MAKE_COPY(
          post(`/api/rules/${id}/make-copy`, { title: `Copy ${suffix}` }),
          context,
        );
        expect(copied.status).toBe(200);
        const { rule } = await copied.json();
        expect(rule.document).toEqual({ sections: [] });
        const row = await prisma.publishedRule.findUniqueOrThrow({
          where: { id: rule.id },
        });
        expect(row.document).toEqual({ sections: [] });
        expect(row.communityPlace).toBeNull();
      });
    });
  },
);
