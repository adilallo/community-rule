import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
type Browser = Map<string, string>;
/** The cookies of the browser that sends the next request. */
let jar: Browser = new Map();
const sentLinks: string[] = [];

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
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

vi.mock("../../lib/server/mail", () => ({
  sendMagicLinkEmail: async (_to: string, url: string) => {
    sentLinks.push(url);
  },
  sendSaveProgressEmail: async ({ verifyUrl }: { verifyUrl: string }) => {
    sentLinks.push(verifyUrl);
  },
}));

import { POST as ASK_FOR_LINK } from "../../app/api/auth/magic-link/request/route";
import { POST as OPEN_LINK } from "../../app/api/auth/magic-link/verify/route";
import { PUT as SAVE_DRAFT } from "../../app/api/drafts/me/route";
import { POST as FINISH } from "../../app/api/rules/route";
import { GET as FILE } from "../../app/api/uploads/[id]/route";
import { prisma } from "../../lib/server/db";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteDiskFilesForUploadIds } from "../../lib/server/uploads/deleteUploadedFiles";
import { linkUploadsToRule } from "../../lib/server/uploads/linkUploads";
import { issueGuestUploadGrantCookie } from "../../lib/server/uploads/uploadGrantCookie";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * A guest's logo and the login link that carries their draft, through the real
 * routes with one set of cookies per browser. The cleanup runs on the whole
 * database: use a throwaway one. Skipped unless TEST_DATABASE_URL is set
 * (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Logos on a login link on Postgres", () => {
  let mark = "";
  let email = "";
  let uploads = "";
  let requests = 0;
  let laptop: Browser;
  let phone: Browser;
  let stranger: Browser;

  function request(
    method: string,
    url: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    requests += 1;
    return new NextRequest(`https://x.test${url}`, {
      method,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `10.8.${requests >> 8}.${requests & 255}`,
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  const fileOf = (id: string) => path.join(uploads, `${id}.png`);
  const urlOf = (id: string) => `/api/uploads/${id}`;
  const rowOf = (id: string) => prisma.upload.findUnique({ where: { id } });
  const draftOf = (address = email) =>
    prisma.ruleDraft.findFirstOrThrow({ where: { user: { email: address } } });

  /** A logo as a guest's browser leaves it. `hours` is its age. */
  async function guestLogo(browser: Browser, hours = 0) {
    const id = randomUUID();
    await writeFile(fileOf(id), "picture");
    await prisma.upload.create({
      data: {
        id,
        mimeType: "image/png",
        byteLength: 7,
        purpose: "communityAvatar",
        createdAt: new Date(Date.now() - hours * 3_600_000),
      },
    });
    jar = browser;
    await issueGuestUploadGrantCookie(id);
    return id;
  }

  async function opens(browser: Browser, id: string) {
    jar = browser;
    const response = await FILE(request("GET", urlOf(id)), {
      params: Promise.resolve({ id }),
    });
    return response.status;
  }

  const draftWith = (
    id: string | null,
    over: Record<string, unknown> = {},
  ) => ({
    title: `Juniper Street ${mark}`,
    communityContext: "We share meals.",
    currentStep: "review",
    ...(id ? { communityAvatarUrl: urlOf(id) } : {}),
    ...over,
  });

  async function askForLink(
    browser: Browser,
    draft: Record<string, unknown>,
    address = email,
    headers: Record<string, string> = {},
  ) {
    jar = browser;
    const response = await ASK_FOR_LINK(
      request(
        "POST",
        "/api/auth/magic-link/request",
        { email: address, next: "/create/review?syncDraft=1", draft },
        headers,
      ),
      undefined,
    );
    expect(response.status).toBe(200);
    return new URL(sentLinks.at(-1)!).searchParams.get("token")!;
  }

  async function openLink(
    browser: Browser,
    token: string,
    choice: Record<string, string> = {},
  ) {
    jar = browser;
    const body = new FormData();
    body.set("token", token);
    for (const [name, value] of Object.entries(choice)) body.set(name, value);
    const response = await OPEN_LINK(
      new NextRequest("https://x.test/api/auth/magic-link/verify", {
        method: "POST",
        body,
      }),
    );
    return response.headers.get("location") ?? "";
  }

  async function save(browser: Browser, payload: Record<string, unknown>) {
    jar = browser;
    const response = await SAVE_DRAFT(
      request("PUT", "/api/drafts/me", { payload }),
      undefined,
    );
    expect(response.status).toBe(200);
  }

  const cleanUp = () =>
    pruneExpiredRecords(prisma, new Date(), {
      deleteUploadFiles: deleteDiskFilesForUploadIds,
    });

  async function expectKept(id: string, kept: boolean) {
    expect(Boolean(await rowOf(id))).toBe(kept);
    expect(existsSync(fileOf(id))).toBe(kept);
  }

  // Refuses before a test writes or deletes anything.
  beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));

  beforeEach(async () => {
    uploads = await mkdtemp(path.join(tmpdir(), "login-link-logo-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    mark = randomUUID().slice(0, 8);
    email = `guest-${mark}@example.org`;
    laptop = new Map();
    phone = new Map();
    stranger = new Map();
    sentLinks.length = 0;
  });

  afterEach(async () => {
    const mine = { email: { contains: mark } };
    await prisma.magicLinkToken.deleteMany({ where: mine });
    await prisma.publishedRule.deleteMany({
      where: { title: { contains: mark } },
    });
    await prisma.upload.deleteMany({ where: { user: mine } });
    await prisma.user.deleteMany({ where: mine });
    await rm(uploads, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

  it("opens in the browser that opens the link, and nowhere else", async () => {
    const logo = await guestLogo(laptop);
    const token = await askForLink(laptop, draftWith(logo));
    expect(await opens(phone, logo)).toBe(404);

    expect(await openLink(phone, token)).toContain("/create/review");

    const draft = await draftOf();
    expect(await rowOf(logo)).toMatchObject({
      draftId: draft.id,
      userId: draft.userId,
      ruleId: null,
    });
    expect(await opens(phone, logo)).toBe(200);
    expect(await opens(stranger, logo)).toBe(404);
    expect(await opens(laptop, logo)).toBe(404);
  });

  it("goes with an account's draft to that account's address only", async () => {
    const owner = await prisma.user.create({ data: { email } });
    const shown = { "X-Shown-Account": owner.id };
    const other = `other-${mark}@example.org`;
    const logo = await guestLogo(laptop);
    const linkFor = (address: string) =>
      prisma.magicLinkToken.findFirstOrThrow({ where: { email: address } });

    await askForLink(laptop, draftWith(logo), other, shown);
    expect(await linkFor(other)).toMatchObject({
      draftPayload: null,
      draftUploadIds: [],
    });

    await askForLink(laptop, draftWith(logo), email, shown);
    expect(await linkFor(email)).toMatchObject({
      draftPayload: draftWith(logo),
      draftUploadIds: [logo],
    });
  });

  it("follows the finished Rule and closes to everyone who cannot read it", async () => {
    const logo = await guestLogo(laptop);
    await openLink(phone, await askForLink(laptop, draftWith(logo)));

    jar = phone;
    const response = await FINISH(
      request("POST", "/api/rules", {
        title: `Juniper Street ${mark}`,
        summary: null,
        document: {
          sections: [
            { categoryName: "Values", entries: [{ title: "Care", body: "" }] },
          ],
          communityAvatarUrl: urlOf(logo),
        },
        draft: {
          revision: (await draftOf()).updatedAt.toISOString(),
          answers: "1",
        },
      }),
      undefined,
    );
    expect(response.status).toBe(200);
    const { rule } = await response.json();

    expect(await rowOf(logo)).toMatchObject({ ruleId: rule.id, draftId: null });
    expect(await opens(phone, logo)).toBe(200);
    expect(await opens(stranger, logo)).toBe(404);
    await cleanUp();
    await expectKept(logo, true);
  });

  it("refuses a file that another browser uploaded", async () => {
    const foreign = await guestLogo(stranger);
    const token = await askForLink(laptop, draftWith(foreign));
    await openLink(phone, token);

    expect(await rowOf(foreign)).toMatchObject({
      userId: null,
      draftId: null,
      ruleId: null,
    });
    expect(await opens(phone, foreign)).toBe(404);
    expect(await opens(laptop, foreign)).toBe(404);
    expect(await opens(stranger, foreign)).toBe(200);
  });

  it("does not take a file that got an owner or a Rule after the link was sent", async () => {
    const rule = await prisma.publishedRule.create({
      data: { title: `Finished ${mark}`, document: { sections: [] } },
    });
    const finished = await guestLogo(laptop);
    const token = await askForLink(laptop, draftWith(finished));
    jar = laptop;
    await linkUploadsToRule({
      ruleId: rule.id,
      document: { logo: urlOf(finished) },
      userId: null,
    });
    await openLink(phone, token);
    expect(await rowOf(finished)).toMatchObject({
      ruleId: rule.id,
      draftId: null,
      userId: null,
    });

    const shared = await guestLogo(laptop);
    const first = await askForLink(laptop, draftWith(shared), `a-${email}`);
    const second = await askForLink(laptop, draftWith(shared), `b-${email}`);
    await openLink(phone, first);
    await openLink(stranger, second);
    expect(await rowOf(shared)).toMatchObject({
      draftId: (await draftOf(`a-${email}`)).id,
    });
    expect(await opens(stranger, shared)).toBe(404);
  });

  it("never moves a file from one Rule to another", async () => {
    const logo = await guestLogo(laptop);
    await openLink(phone, await askForLink(laptop, draftWith(logo)));
    const { userId } = await draftOf();
    const [first, second] = await Promise.all(
      ["First", "Second"].map((name) =>
        prisma.publishedRule.create({
          data: { userId, title: `${name} ${mark}`, document: {} },
        }),
      ),
    );
    const document = { logo: urlOf(logo) };
    await linkUploadsToRule({ ruleId: first.id, document, userId });
    await linkUploadsToRule({ ruleId: second.id, document, userId });
    expect(await rowOf(logo)).toMatchObject({ ruleId: first.id });
  });

  it("outlives the daily cleanup while its link works, and not after", async () => {
    const waiting = await guestLogo(laptop, 25);
    const unused = await guestLogo(laptop, 25);
    await askForLink(laptop, draftWith(waiting));

    await cleanUp();
    await expectKept(waiting, true);
    await expectKept(unused, false);

    await prisma.magicLinkToken.updateMany({
      where: { email },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await cleanUp();
    await expectKept(waiting, false);
  });

  it("stays open after another logo replaced it, until the draft has been left for a month", async () => {
    const old = await guestLogo(laptop, 72);
    await openLink(phone, await askForLink(laptop, draftWith(old)));
    const current = await guestLogo(phone, 72);
    const saveWith = async (id: string) =>
      save(
        phone,
        draftWith(id, {
          serverDraftRevision: (await draftOf()).updatedAt.toISOString(),
        }),
      );
    await saveWith(current);
    await cleanUp();
    expect(await opens(phone, old)).toBe(200);

    // As a second tab does, or Undo.
    await saveWith(old);
    await cleanUp();
    expect(await opens(phone, old)).toBe(200);
    await saveWith(current);

    await prisma.ruleDraft.update({
      where: { id: (await draftOf()).id },
      data: { updatedAt: new Date(Date.now() - 31 * 24 * 3_600_000) },
    });
    await cleanUp();
    await expectKept(old, false);
    await expectKept(current, true);
    expect(await opens(phone, current)).toBe(200);
  });

  it.each([
    { choice: "replace", taken: true },
    { choice: "keep", taken: false },
  ])(
    "ties the link's logo only to the draft that stays ($choice)",
    async ({ choice, taken }) => {
      const saved = await guestLogo(phone, 25);
      await openLink(phone, await askForLink(phone, draftWith(saved)));
      const draft = await draftOf();
      const fromLink = await guestLogo(laptop, 25);
      const token = await askForLinkAgain(
        draftWith(fromLink, { title: `Mill Lane ${mark}` }),
      );
      await openLink(phone, token, {
        draft: choice,
        revision: draft.updatedAt.toISOString(),
      });

      expect(await rowOf(fromLink)).toMatchObject({
        userId: taken ? draft.userId : null,
        draftId: taken ? draft.id : null,
        ruleId: null,
      });
      await cleanUp();
      await expectKept(fromLink, taken);
      await expectKept(saved, true);
      expect(await opens(phone, taken ? fromLink : saved)).toBe(200);
    },
  );

  it("spends nothing when the logo cannot be tied, and works on the next try", async () => {
    const logo = await guestLogo(laptop);
    const token = await askForLink(laptop, draftWith(logo));
    // Only this file's own update fails, after the link and draft are written.
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Upload" ADD CONSTRAINT "test_no_link" CHECK ("id" <> '${logo}' OR "draftId" IS NULL)`,
    );
    try {
      expect(await openLink(phone, token)).toContain("/login?error=server");
    } finally {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "Upload" DROP CONSTRAINT "test_no_link"`,
      );
    }
    expect(await prisma.user.count({ where: { email } })).toBe(0);
    expect(await rowOf(logo)).toMatchObject({ userId: null, draftId: null });

    expect(await openLink(phone, token)).toContain("/create/review");
    expect(await opens(phone, logo)).toBe(200);
  });

  it("stays with the person who opens a second link to the same address", async () => {
    const logo = await guestLogo(laptop, 25);
    await openLink(phone, await askForLink(laptop, draftWith(logo)));
    const token = await askForLinkAgain(draftWith(logo));
    const [link] = await prisma.magicLinkToken.findMany({ where: { email } });
    expect(link.draftUploadIds).toEqual([]);

    expect(await openLink(phone, token)).toContain("/create/review");
    await cleanUp();
    expect(await rowOf(logo)).toMatchObject({ draftId: (await draftOf()).id });
    expect(await opens(phone, logo)).toBe(200);
  });

  async function askForLinkAgain(draft: Record<string, unknown>) {
    vi.useFakeTimers({ now: Date.now() + 61_000, toFake: ["Date"] });
    try {
      return await askForLink(laptop, draft);
    } finally {
      vi.useRealTimers();
    }
  }
});
