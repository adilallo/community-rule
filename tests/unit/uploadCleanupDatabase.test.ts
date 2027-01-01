import { execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { PrismaClient } from "@prisma/client";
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
const DAY = 24 * 3_600_000;
type Browser = Map<string, string>;
type Step = (() => Promise<unknown>) | null;

/** The cookies of the browser that sends the next request. */
let jar: Browser = new Map();
const sentLinks: string[] = [];
/** Runs once, right after a Finish has written its Rule. */
let afterRuleIsWritten: Step = null;
/** Runs once, when a saved Rule is about to take its files. */
let beforeFilesAreLinked: Step = null;

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }).$extends({
      query: {
        publishedRule: {
          async create({ args, query }) {
            const written = await query(args);
            const step = afterRuleIsWritten;
            afterRuleIsWritten = null;
            await step?.();
            return written;
          },
        },
        upload: {
          async updateMany({ args, query }) {
            const step = beforeFilesAreLinked;
            beforeFilesAreLinked = null;
            await step?.();
            return query(args);
          },
        },
      },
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
import {
  DELETE as DELETE_DRAFT,
  PUT as SAVE_DRAFT,
} from "../../app/api/drafts/me/route";
import {
  DELETE as DELETE_RULE,
  PATCH as SAVE_RULE,
} from "../../app/api/rules/[id]/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import { POST as FINISH } from "../../app/api/rules/route";
import { DELETE as DELETE_ACCOUNT } from "../../app/api/user/me/route";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { answersVersion } from "../../lib/create/finishedAnswers";
import { prisma } from "../../lib/server/db";
import { claimGuestRulesByHashes } from "../../lib/server/guestRuleClaim";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteDiskFilesForUploadIds } from "../../lib/server/uploads/deleteUploadedFiles";
import { issueGuestUploadGrantCookie } from "../../lib/server/uploads/uploadGrantCookie";
import { holdUploads, lockUploads } from "../../lib/server/uploads/uploadsLock";
import { buildAsInTheImage } from "../utils/imageBundle";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * What the daily cleanup may delete, with another step placed between its first
 * look and its delete. It runs on the whole database: use a throwaway one.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("The upload cleanup on Postgres", () => {
  let mark = "";
  let email = "";
  let uploads = "";
  let requests = 0;
  let guest: Browser;
  let account: Browser;
  let made: string[] = [];
  let removed: string[] = [];
  /** Runs once, right before the files are deleted. */
  let beforeFilesGo: Step = null;

  function request(method: string, url: string, body?: unknown) {
    requests += 1;
    return new NextRequest(`https://x.test${url}`, {
      method,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `10.9.${requests >> 8}.${requests & 255}`,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  const params = (id: string) => ({ params: Promise.resolve({ id }) });
  const fileOf = (id: string) => path.join(uploads, `${id}.png`);
  const urlOf = (id: string) => `/api/uploads/${id}`;
  const ago = (ms: number) => new Date(Date.now() - ms);
  const draftOf = () =>
    prisma.ruleDraft.findFirstOrThrow({ where: { user: { email } } });
  const accountId = async () => (await draftOf()).userId;

  /** A picture old enough for the cleanup, as this browser uploaded it. */
  async function logo(
    browser: Browser,
    over: { ruleId?: string; createdAt?: Date } = {},
  ) {
    const id = randomUUID();
    made.push(id);
    await writeFile(fileOf(id), "picture");
    await prisma.upload.create({
      data: {
        id,
        mimeType: "image/png",
        byteLength: 7,
        purpose: "communityAvatar",
        createdAt: ago(3 * DAY),
        ...over,
      },
    });
    jar = browser;
    await issueGuestUploadGrantCookie(id);
    return id;
  }

  const draftWith = (id: string) => ({
    title: `Juniper Street ${mark}`,
    communityContext: "We share meals.",
    currentStep: "review",
    communityAvatarUrl: urlOf(id),
  });

  const documentWith = (id: string) => ({
    sections: [
      { categoryName: "Values", entries: [{ title: "Care", body: "" }] },
    ],
    communityAvatarUrl: urlOf(id),
  });

  async function askForLink(browser: Browser, id: string, address = email) {
    jar = browser;
    const response = await ASK_FOR_LINK(
      request("POST", "/api/auth/magic-link/request", {
        email: address,
        next: "/create/review?syncDraft=1",
        draft: draftWith(id),
      }),
      undefined,
    );
    expect(response.status).toBe(200);
    return new URL(sentLinks.at(-1)!).searchParams.get("token")!;
  }

  async function openLink(browser: Browser, token: string) {
    jar = browser;
    const body = new FormData();
    body.set("token", token);
    const response = await OPEN_LINK(
      new NextRequest("https://x.test/api/auth/magic-link/verify", {
        method: "POST",
        body,
      }),
    );
    expect(response.headers.get("location")).toContain("/create/review");
  }

  async function saveDraft(id: string) {
    jar = account;
    const response = await SAVE_DRAFT(
      request("PUT", "/api/drafts/me", {
        payload: {
          ...draftWith(id),
          serverDraftRevision: (await draftOf()).updatedAt.toISOString(),
        },
      }),
      undefined,
    );
    expect(response.status).toBe(200);
  }

  const newFinishId = () => randomBytes(32).toString("hex");

  let pressed = 0;

  async function finish(browser: Browser, id: string, finishId?: string) {
    jar = browser;
    const response = await FINISH(
      request("POST", "/api/rules", {
        title: `Finished ${mark}`,
        summary: null,
        document: documentWith(id),
        ...(finishId ? { finishId, finishPressedAt: (pressed += 1) } : {}),
      }),
      undefined,
    );
    expect(response.status).toBe(200);
    return (await response.json()).rule.id as string;
  }

  const ruleWith = (
    document: object,
    over: {
      userId?: string;
      createdAt?: Date;
      claimTokenHash?: string;
      deletingSince?: Date;
      seeded?: boolean;
      visibility?: "private" | "shared_by_link" | "public_and_featured";
    } = {},
  ) =>
    prisma.publishedRule.create({
      data: { title: `Rule ${mark}`, document, ...over },
    });

  const deleteUploadFiles = async (ids: string[]) => {
    const step = beforeFilesGo;
    beforeFilesGo = null;
    await step?.();
    removed.push(...ids);
    return deleteDiskFilesForUploadIds(ids);
  };

  /** One cleanup. `step` runs once, right after its first look. */
  function cleanUp(step: Step = null, look = "Upload") {
    let next = step;
    const db = prisma.$extends({
      query: {
        async $allOperations({ model, operation, args, query }) {
          const found = await query(args);
          const looked =
            operation === "$queryRaw" ||
            (model === look && operation === "findMany");
          if (looked && next) {
            const run = next;
            next = null;
            await run();
          }
          return found;
        },
      },
    }) as unknown as PrismaClient;
    return pruneExpiredRecords(db, new Date(), { deleteUploadFiles }).finally(
      () => expect(next).toBeNull(),
    );
  }

  async function expectKept(id: string, kept: boolean) {
    const row = await prisma.upload.findUnique({ where: { id } });
    expect(Boolean(row)).toBe(kept);
    expect(existsSync(fileOf(id))).toBe(kept);
  }

  /** Until `work` has ended or somebody waits for a lock in this database. */
  async function endedOrWaiting(work: Promise<unknown>) {
    let ended = false;
    const end = () => void (ended = true);
    work.then(end, end);
    for (let turn = 0; turn < 400; turn += 1) {
      const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (ended || waiting > 0) return ended ? "ended" : "waiting";
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error("It neither ended nor waited.");
  }

  // Refuses before a test writes or deletes anything.
  beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));

  beforeEach(async () => {
    uploads = await mkdtemp(path.join(tmpdir(), "upload-cleanup-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    mark = randomUUID().slice(0, 8);
    email = `person-${mark}@example.org`;
    guest = new Map();
    account = new Map();
    sentLinks.length = 0;
    afterRuleIsWritten = null;
    beforeFilesAreLinked = null;
    beforeFilesGo = null;
    // What other tests left behind would change the counts.
    await cleanUp();
    made = [];
    removed = [];
  });

  afterEach(async () => {
    const mine = { email: { contains: mark } };
    await prisma.magicLinkToken.deleteMany({ where: mine });
    await prisma.publishedRule.deleteMany({
      where: { title: { contains: mark } },
    });
    await prisma.upload.deleteMany({ where: { id: { in: made } } });
    await prisma.user.deleteMany({ where: mine });
    await rm(uploads, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

  /** An account whose draft shows `current`, after it had shown `old`. */
  async function draftWithReplacedLogo() {
    const old = await logo(account);
    await openLink(account, await askForLink(account, old));
    const current = await logo(account);
    await saveDraft(current);
    await prisma.ruleDraft.update({
      where: { id: (await draftOf()).id },
      data: { updatedAt: ago(31 * DAY) },
    });
    return { old, current };
  }

  it("keeps a logo that is put back into the draft", async () => {
    const { old, current } = await draftWithReplacedLogo();
    await cleanUp(() => saveDraft(old));
    await expectKept(old, true);
    await expectKept(current, true);
  });

  it.each(["an account", "a guest"])(
    "keeps the logo of a Rule whose Finish by %s has not committed yet",
    async (who) => {
      const browser = who === "a guest" ? guest : account;
      if (browser === account) {
        await openLink(account, await askForLink(account, await logo(account)));
      }
      const picked = await logo(browser);
      let cleaning: Promise<unknown> = Promise.resolve();
      afterRuleIsWritten = async () => {
        cleaning = cleanUp(async () => {});
        await endedOrWaiting(cleaning);
      };
      const ruleId = await finish(browser, picked);
      await cleaning;
      await expectKept(picked, true);
      expect(
        await prisma.upload.findUnique({ where: { id: picked } }),
      ).toMatchObject({ ruleId });
    },
  );

  it("keeps the logo of a finished Rule that is not linked to it yet", async () => {
    const picked = await logo(guest);
    beforeFilesAreLinked = () => cleanUp();
    const ruleId = await finish(guest, picked);
    await expectKept(picked, true);
    expect(
      await prisma.upload.findUnique({ where: { id: picked } }),
    ).toMatchObject({ ruleId });
  });

  it("keeps a logo that a new login link carries", async () => {
    const waiting = await logo(guest);
    await cleanUp(() => askForLink(guest, waiting));
    await expectKept(waiting, true);
  });

  it("removes a file before its row, while saves still wait", async () => {
    const unused = await logo(guest);
    const waiting = await logo(guest);
    const later = await logo(guest, { createdAt: new Date() });
    let saving: Promise<unknown> = Promise.resolve();
    let seen = "";
    beforeFilesGo = async () => {
      await expectKept(unused, true);
      saving = askForLink(guest, later, `later-${email}`);
      seen = await endedOrWaiting(saving);
    };
    const result = await cleanUp(() => askForLink(guest, waiting));
    await saving;
    expect(seen).toBe("waiting");
    await expectKept(unused, false);
    await expectKept(waiting, true);
    expect(removed).toEqual([unused]);
    expect(result.unlinkedUploads).toBe(1);
  });

  async function oldGuestRule() {
    const claimTokenHash = `claim-hash-${mark}`;
    const rule = await ruleWith(
      {},
      { createdAt: ago(31 * DAY), claimTokenHash },
    );
    const picture = await logo(guest, { ruleId: rule.id });
    await openLink(account, await askForLink(account, await logo(account)));
    return { rule, picture, claimTokenHash, userId: await accountId() };
  }

  const ownerOf = async (id: string) =>
    (await prisma.publishedRule.findUnique({ where: { id } }))?.userId;

  it("keeps a guest Rule that is claimed, and its logo", async () => {
    const { rule, picture, claimTokenHash, userId } = await oldGuestRule();
    await cleanUp(
      () => claimGuestRulesByHashes(userId, [claimTokenHash]),
      "PublishedRule",
    );
    expect(await ownerOf(rule.id)).toBe(userId);
    await expectKept(picture, true);
  });

  it("waits for a claim under way", async () => {
    const { rule, picture, userId } = await oldGuestRule();
    let cleaning: Promise<unknown> = Promise.resolve();
    await prisma.$transaction(async (tx) => {
      await tx.publishedRule.update({
        where: { id: rule.id },
        data: { userId },
      });
      cleaning = cleanUp(async () => {}, "PublishedRule");
      await endedOrWaiting(cleaning);
    });
    await cleaning;
    expect(await ownerOf(rule.id)).toBe(userId);
    await expectKept(picture, true);
  });

  it("keeps a file of a deleted guest Rule that another Rule or a draft shows", async () => {
    const rule = await ruleWith({}, { createdAt: ago(31 * DAY) });
    const [own, inRule, inDraft] = [
      await logo(guest, { ruleId: rule.id }),
      await logo(guest, { ruleId: rule.id }),
      await logo(guest, { ruleId: rule.id }),
    ];
    await ruleWith({
      logo: urlOf(inRule).toUpperCase().replace("/API/UPLOADS", "/api/uploads"),
    });
    await openLink(account, await askForLink(account, inDraft));

    const result = await cleanUp();
    await expectKept(own, false);
    await expectKept(inRule, true);
    await expectKept(inDraft, true);
    expect(await ownerOf(rule.id)).toBeUndefined();
    expect(removed).toEqual([own]);
    expect(result).toMatchObject({ ownerlessRules: 1, unlinkedUploads: 1 });

    // They are old and without a Rule from now on, on every later day.
    await cleanUp();
    await expectKept(inRule, true);
    await expectKept(inDraft, true);
  });

  it("deletes only guest Rules past the claim, never seeded or featured ones", async () => {
    const createdAt = ago(31 * DAY);
    await openLink(account, await askForLink(account, await logo(account)));
    const old = await ruleWith({}, { createdAt });
    const shared = await ruleWith(
      {},
      { createdAt, visibility: "shared_by_link" },
    );
    const kept = [
      await ruleWith({}, { createdAt: ago(29 * DAY) }),
      await ruleWith({}, { createdAt, seeded: true }),
      await ruleWith({}, { createdAt, visibility: "public_and_featured" }),
      await ruleWith({}, { createdAt, userId: await accountId() }),
      await ruleWith({}, { createdAt, deletingSince: ago(DAY) }),
    ].map((rule) => rule.id);

    expect(await cleanUp()).toMatchObject({ ownerlessRules: 2 });
    const left = await prisma.publishedRule.findMany({
      where: { id: { in: [old.id, shared.id, ...kept] } },
      select: { id: true },
    });
    expect(left.map((rule) => rule.id).sort()).toEqual(kept.sort());
  });

  /** `unlink` refuses a folder for every user, root too. */
  async function makeStuck(id: string) {
    await rm(fileOf(id));
    await mkdir(fileOf(id));
  }

  async function makeFree(id: string) {
    await rm(fileOf(id), { recursive: true });
    await writeFile(fileOf(id), "picture");
  }

  describe("a Rule is saved with a logo that was deleted", () => {
    const send = (browser: Browser, id: string, over: object = {}) => {
      jar = browser;
      return FINISH(
        request("POST", "/api/rules", {
          title: `Finished ${mark}`,
          summary: null,
          document: documentWith(id),
          ...over,
        }),
        undefined,
      );
    };
    const finished = () =>
      prisma.publishedRule.findMany({ where: { title: `Finished ${mark}` } });

    async function deletedLogo(browser: Browser) {
      const id = await logo(browser);
      await prisma.upload.delete({ where: { id } });
      return id;
    }

    function expectNoLogoIn(rule: { document: unknown }) {
      expect(rule.document).toHaveProperty("sections");
      expect(rule.document).not.toHaveProperty("communityAvatarUrl");
    }

    beforeEach(async () => {
      await openLink(account, await askForLink(account, await logo(account)));
    });

    it("a guest's Finish leaves it out, and sent again it finds the same Rule", async () => {
      const gone = await deletedLogo(guest);
      const press = { finishId: newFinishId(), finishPressedAt: 1 };
      const answers = [];
      for (let turn = 0; turn < 2; turn += 1) {
        const response = await send(guest, gone, press);
        expect(response.status).toBe(200);
        answers.push(await response.json());
      }
      const [rule, ...others] = await finished();
      expect(others).toEqual([]);
      expectNoLogoIn(rule);
      for (const answer of answers) {
        expect(answer).toMatchObject({
          rule: { id: rule.id },
          logoRemoved: true,
        });
        expect(answer).not.toHaveProperty("kept");
      }
    });

    it("an account's Finish leaves it out, and sent again it finds the same Rule", async () => {
      const gone = await deletedLogo(account);
      const first = await (await send(account, gone)).json();
      const second = await (await send(account, gone)).json();
      const [rule, ...others] = await finished();
      expect(others).toEqual([]);
      expectNoLogoIn(rule);
      expect(first).toMatchObject({ rule: { id: rule.id }, logoRemoved: true });
      expect(second).toMatchObject({
        rule: { id: rule.id },
        alreadySaved: true,
        logoRemoved: true,
      });
    });

    it("an edited Rule leaves it out and keeps the rest", async () => {
      const { id } = await ruleWith(
        { sections: [] },
        { userId: await accountId() },
      );
      const gone = await deletedLogo(account);
      const response = await SAVE_RULE(
        request("PATCH", `/api/rules/${id}`, {
          title: `Edited ${mark}`,
          summary: null,
          document: documentWith(gone),
        }),
        params(id),
      );
      expect(await response.json()).toEqual({ ok: true, logoRemoved: true });
      const rule = await prisma.publishedRule.findUniqueOrThrow({
        where: { id },
      });
      expect(rule.title).toBe(`Edited ${mark}`);
      expectNoLogoIn(rule);
    });

    it("a finished draft that names it does not come back", async () => {
      const gone = await deletedLogo(account);
      const answers = {
        title: `Finished ${mark}`,
        communityContext: "We share meals.",
        selectedCoreValueIds: ["ecology"],
        coreValuesChipsSnapshot: [
          { id: "ecology", label: "Ecology", state: "selected" },
        ],
        communityAvatarUrl: urlOf(gone),
      } as CreateFlowState;
      const built = buildPublishPayload(answers);
      if (built.ok === false) throw new Error(built.error);
      const { title, summary, document } = built;
      const response = await send(account, gone, { title, summary, document });
      expect(await response.json()).toMatchObject({ logoRemoved: true });

      const late = await SAVE_DRAFT(
        request("PUT", "/api/drafts/me", {
          payload: {
            ...answers,
            serverDraftRevision: (await draftOf()).updatedAt.toISOString(),
            lastFinish: answersVersion(answers),
          },
        }),
        undefined,
      );
      expect(late.status).toBe(200);
      expect(await late.json()).toMatchObject({ alreadyFinished: true });
    });

    it("keeps a logo that is there but belongs to somebody else", async () => {
      const others = await logo(guest);
      const answer = await (await send(account, others)).json();
      expect(answer).not.toHaveProperty("logoRemoved");
      const [rule] = await finished();
      expect(rule.document).toMatchObject(documentWith(others));
    });
  });

  describe("a Rule is saved with a file in an agreement that was deleted", () => {
    const withFile = (id: string) => ({
      sections: [
        {
          categoryName: "Membership",
          entries: [
            {
              title: "Open Access",
              body: "",
              blocks: [{ label: "Form", body: "form.pdf", fileUrl: urlOf(id) }],
            },
          ],
        },
      ],
    });
    const named = () =>
      prisma.publishedRule.findMany({ where: { title: `Finished ${mark}` } });

    async function deletedFile(browser: Browser) {
      const id = await logo(browser);
      await prisma.upload.delete({ where: { id } });
      return id;
    }

    function send(browser: Browser, id: string, over: object = {}) {
      jar = browser;
      return FINISH(
        request("POST", "/api/rules", {
          title: `Finished ${mark}`,
          summary: null,
          document: withFile(id),
          ...over,
        }),
        undefined,
      );
    }

    async function expectRefused(response: Response, id: string) {
      expect(response.status).toBe(422);
      expect(await response.json()).toMatchObject({
        error: { code: "file_missing" },
        details: { missingFiles: [urlOf(id)] },
      });
    }

    beforeEach(async () => {
      await openLink(account, await askForLink(account, await logo(account)));
    });

    it("saves no Rule, and keeps the account's draft", async () => {
      const before = await draftOf();
      for (const browser of [guest, account]) {
        const gone = await deletedFile(browser);
        await expectRefused(await send(browser, gone), gone);
      }
      expect(await named()).toEqual([]);
      expect(await draftOf()).toEqual(before);
    });

    it("finishes once the file was added again", async () => {
      const finishId = newFinishId();
      const gone = await deletedFile(guest);
      await expectRefused(
        await send(guest, gone, { finishId, finishPressedAt: 1 }),
        gone,
      );
      const added = await logo(guest);
      const response = await send(guest, added, {
        finishId,
        finishPressedAt: 2,
      });
      expect(response.status).toBe(200);
      const [rule, ...others] = await named();
      expect(others).toEqual([]);
      expect(rule.document).toEqual(withFile(added));
    });

    it("leaves a finished Rule as it was", async () => {
      const kept = await ruleWith(
        { sections: [] },
        { userId: await accountId() },
      );
      const gone = await deletedFile(account);
      const response = await SAVE_RULE(
        request("PATCH", `/api/rules/${kept.id}`, {
          title: `Edited ${mark}`,
          summary: null,
          document: withFile(gone),
        }),
        params(kept.id),
      );
      await expectRefused(response, gone);
      expect(
        await prisma.publishedRule.findUniqueOrThrow({
          where: { id: kept.id },
        }),
      ).toEqual(kept);
    });

    it("keeps a file that is there but belongs to somebody else", async () => {
      const others = await logo(guest);
      expect((await send(account, others)).status).toBe(200);
    });
  });

  describe("a Rule or an account is deleted", () => {
    const rowOf = (id: string) => prisma.upload.findUnique({ where: { id } });
    const free = { userId: null, draftId: null, ruleId: null };
    let userId = "";
    let draftLogo = "";

    beforeEach(async () => {
      draftLogo = await logo(account);
      await openLink(account, await askForLink(account, draftLogo));
      userId = await accountId();
    });

    const deleteRule = (id: string) => {
      jar = account;
      return DELETE_RULE(request("DELETE", `/api/rules/${id}`), params(id));
    };
    const deleteAccount = () => {
      jar = account;
      return DELETE_ACCOUNT(
        new NextRequest("https://x.test/api/user/me", {
          method: "DELETE",
          headers: { "X-Shown-Account": userId },
        }),
        undefined,
      );
    };

    it("keeps the row of a Rule's file that fails, for the daily job", async () => {
      const rule = await ruleWith({}, { userId });
      const stuck = await logo(account, { ruleId: rule.id });
      const gone = await logo(account, { ruleId: rule.id });
      await prisma.upload.updateMany({
        where: { ruleId: rule.id },
        data: { userId },
      });
      await makeStuck(stuck);

      expect((await deleteRule(rule.id)).status).toBe(200);
      expect(await ownerOf(rule.id)).toBeUndefined();
      await expectKept(gone, false);
      expect(await rowOf(stuck)).toMatchObject(free);
      await expectKept(draftLogo, true);

      await makeFree(stuck);
      await cleanUp();
      await expectKept(stuck, false);
      await expectKept(draftLogo, true);
    });

    it("keeps the rows of an account's files that fail, for the daily job", async () => {
      const rule = await ruleWith({}, { userId });
      const inRule = await logo(account, { ruleId: rule.id });
      const unused = await logo(account);
      const gone = await logo(account);
      await prisma.upload.updateMany({
        where: { id: { in: [unused, gone] } },
        data: { userId },
      });
      const others = await logo(guest);
      const stuck = [draftLogo, inRule, unused];
      for (const id of stuck) await makeStuck(id);

      expect((await deleteAccount()).status).toBe(200);
      expect(await prisma.user.count({ where: { id: userId } })).toBe(0);
      expect(await ownerOf(rule.id)).toBeUndefined();
      await expectKept(gone, false);
      for (const id of stuck) expect(await rowOf(id)).toMatchObject(free);
      await expectKept(others, true);

      for (const id of stuck) await makeFree(id);
      await cleanUp();
      for (const id of stuck) await expectKept(id, false);
    });

    it("deletes the Rule and keeps the row without an upload folder", async () => {
      const rule = await ruleWith({}, { userId });
      const picture = await logo(account, { ruleId: rule.id });
      vi.stubEnv("UPLOAD_ROOT", "");
      expect((await deleteRule(rule.id)).status).toBe(200);
      vi.stubEnv("UPLOAD_ROOT", uploads);
      expect(await rowOf(picture)).toMatchObject(free);
      await expectKept(picture, true);
    });

    it("keeps every file when the Rule itself cannot be deleted", async () => {
      const rule = await ruleWith({}, { userId });
      const picture = await logo(account, { ruleId: rule.id });
      await prisma.$executeRawUnsafe(`
        CREATE FUNCTION refuse_delete() RETURNS trigger LANGUAGE plpgsql
        AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$`);
      await prisma.$executeRawUnsafe(`
        CREATE TRIGGER refuse_delete BEFORE DELETE ON "PublishedRule"
        FOR EACH ROW EXECUTE FUNCTION refuse_delete()`);
      try {
        expect((await deleteRule(rule.id)).status).toBe(500);
        expect((await deleteAccount()).status).toBe(500);
      } finally {
        await prisma.$executeRawUnsafe(`DROP FUNCTION refuse_delete() CASCADE`);
      }
      expect(await rowOf(picture)).toMatchObject({ ruleId: rule.id });
      await expectKept(picture, true);
      await expectKept(draftLogo, true);
      expect(await ownerOf(rule.id)).toBe(userId);
    });
  });

  it("keeps a replaced logo that a Rule is being saved with while the draft is deleted", async () => {
    const { old } = await draftWithReplacedLogo();
    const userId = await accountId();
    jar = account;
    let deleting: Promise<Response> | undefined;
    await prisma.$transaction(async (tx) => {
      await holdUploads(tx);
      await tx.publishedRule.create({
        data: { userId, title: `Rule ${mark}`, document: documentWith(old) },
      });
      deleting = DELETE_DRAFT(request("DELETE", "/api/drafts/me"), undefined);
      await endedOrWaiting(deleting);
    });
    expect((await deleting)?.status).toBe(200);
    await expectKept(old, true);
  });

  describe("a save waits while the cleanup deletes", () => {
    let ownRule = "";
    let othersRule = "";
    let picked = "";
    let token = "";
    let finishedBefore = "";

    beforeEach(async () => {
      await openLink(account, await askForLink(account, await logo(account)));
      const userId = await accountId();
      ownRule = (await ruleWith({ sections: [] }, { userId })).id;
      othersRule = (await ruleWith({ sections: [] })).id;
      await prisma.ruleStakeholder.create({
        data: { ruleId: othersRule, email, userId },
      });
      picked = await logo(guest);
      token = await askForLink(guest, picked, `second-${email}`);
      jar = account;
      await issueGuestUploadGrantCookie(picked);
      finishedBefore = newFinishId();
      await finish(new Map(), await logo(guest), finishedBefore);
    });

    const saves: Array<[string, () => Promise<unknown>]> = [
      ["a guest's Finish", () => finish(guest, picked)],
      [
        "a guest's Finish that names itself",
        () => finish(guest, picked, newFinishId()),
      ],
      [
        "a guest's Finish that is sent again",
        () => finish(guest, picked, finishedBefore),
      ],
      ["an account's Finish", () => finish(account, picked)],
      ["a draft save", () => saveDraft(picked)],
      [
        "a draft delete",
        () => {
          jar = account;
          return DELETE_DRAFT(request("DELETE", "/api/drafts/me"), undefined);
        },
      ],
      [
        "an edited Rule",
        () => {
          jar = account;
          return SAVE_RULE(
            request("PATCH", `/api/rules/${ownRule}`, {
              title: `Edited ${mark}`,
              summary: null,
              document: documentWith(picked),
            }),
            params(ownRule),
          );
        },
      ],
      [
        "Duplicate",
        () => {
          jar = account;
          return DUPLICATE(
            request("POST", `/api/rules/${ownRule}/duplicate`),
            params(ownRule),
          );
        },
      ],
      [
        "Make a copy",
        () => {
          jar = account;
          return MAKE_COPY(
            request("POST", `/api/rules/${othersRule}/make-copy`, {
              title: `Copied ${mark}`,
            }),
            params(othersRule),
          );
        },
      ],
      [
        "asking for a login link",
        () => askForLink(guest, picked, `third-${email}`),
      ],
      ["opening a login link", () => openLink(guest, token)],
    ];

    it.each(saves)("%s", async (_name, save) => {
      let saving: Promise<unknown> = Promise.resolve();
      const seen = await prisma.$transaction(
        async (tx) => {
          await lockUploads(tx);
          saving = save();
          return endedOrWaiting(saving);
        },
        { timeout: 20_000 },
      );
      const answer = await saving;
      expect(seen).toBe("waiting");
      if (answer instanceof Response) expect(answer.status).toBe(200);
    });
  });

  describe("as the daily job runs it", () => {
    const run = promisify(execFile);
    let bundle = "";

    beforeAll(async () => {
      bundle = await mkdtemp(path.join(tmpdir(), "daily-job-"));
      for (const [script, name] of [
        ["prune-sessions", "prune-expired"],
        ["list-files-without-record", "list-files-without-record"],
      ]) {
        await buildAsInTheImage(
          `scripts/${script}.ts`,
          `${name}.bundle.cjs`,
          bundle,
        );
      }
    });

    afterAll(() => rm(bundle, { recursive: true, force: true }));

    const runBundle = (
      name: string,
      env: Record<string, string>,
      args: string[] = [],
    ) =>
      run(
        process.execPath,
        [path.join(bundle, `${name}.bundle.cjs`), ...args],
        {
          cwd: bundle,
          env: {
            NODE_ENV: "production",
            NODE_PATH: path.resolve("node_modules"),
            CLOUDRON_POSTGRESQL_URL: databaseUrl,
            ...env,
          },
        },
      );
    const dailyJob = (env: Record<string, string>, ...args: string[]) =>
      runBundle("prune-expired", env, args);
    const list = (env: Record<string, string> = { UPLOAD_ROOT: uploads }) =>
      runBundle("list-files-without-record", env);

    /** One run, with what it counted and what it logged. */
    async function runs() {
      const { stdout, stderr } = await dailyJob({ UPLOAD_ROOT: uploads });
      return { counted: JSON.parse(stdout), stderr };
    }

    it("removes a logo replaced long ago, row and file, and keeps the current one", async () => {
      const { old, current } = await draftWithReplacedLogo();
      const { counted } = await runs();
      await expectKept(old, false);
      await expectKept(current, true);
      expect(counted).toMatchObject({ scope: "global", unlinkedUploads: 1 });
    });

    it("removes a file nothing uses after one day, and not before", async () => {
      const old = await logo(guest, { createdAt: ago(DAY + 60_000) });
      const recent = await logo(guest, { createdAt: ago(DAY - 60_000) });
      const { counted } = await runs();
      await expectKept(old, false);
      await expectKept(recent, true);
      expect(counted.unlinkedUploads).toBe(1);
    });

    it("removes a private guest Rule after 30 days with its logo", async () => {
      const rule = await ruleWith(
        {},
        { createdAt: ago(31 * DAY), visibility: "private" },
      );
      const picture = await logo(guest, { ruleId: rule.id });
      const { counted } = await runs();
      expect(await ownerOf(rule.id)).toBeUndefined();
      await expectKept(picture, false);
      expect(counted).toMatchObject({ ownerlessRules: 1, unlinkedUploads: 1 });
    });

    it.each([
      ["featured", { visibility: "public_and_featured" as const }],
      ["pilot", { seeded: true }],
    ])("keeps an old %s Rule and its pictures", async (_name, over) => {
      const createdAt = ago(31 * DAY);
      const named = await logo(guest, { createdAt });
      const rule = await ruleWith(documentWith(named), { createdAt, ...over });
      const linked = await logo(guest, { ruleId: rule.id, createdAt });
      const { counted } = await runs();
      expect(await ownerOf(rule.id)).toBeNull();
      await expectKept(named, true);
      await expectKept(linked, true);
      expect(counted).toMatchObject({ ownerlessRules: 0, unlinkedUploads: 0 });
    });

    it("keeps the row of a file it cannot delete, and removes both in a later run", async () => {
      const rule = await ruleWith({}, { createdAt: ago(31 * DAY) });
      const stuck = [await logo(guest), await logo(guest, { ruleId: rule.id })];
      const free = await logo(guest);
      for (const id of stuck) await makeStuck(id);

      const first = await runs();
      expect(await ownerOf(rule.id)).toBeUndefined();
      await expectKept(free, false);
      for (const id of stuck) {
        await expectKept(id, true);
        expect(first.stderr).toContain(`failed to unlink file ${id}`);
      }
      expect(first.counted).toMatchObject({
        ownerlessRules: 1,
        unlinkedUploads: 1,
      });

      for (const id of stuck) await makeFree(id);
      const second = await runs();
      for (const id of stuck) await expectKept(id, false);
      expect(second.counted).toMatchObject({
        ownerlessRules: 0,
        unlinkedUploads: 2,
      });
    });

    it("lists the files without a record and changes nothing", async () => {
      const recorded = await logo(guest);
      const [picture, document, saving] = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ];
      const day = new Date("2026-11-03T09:30:00.000Z");
      for (const [name, text] of [
        [`${picture}.webp`, "picture"],
        [`${document}.pdf`, "agreement"],
        ["notes.txt", "x"],
      ]) {
        await writeFile(path.join(uploads, name), text);
        await utimes(path.join(uploads, name), day, day);
      }
      await writeFile(path.join(uploads, `${saving}.png`), "picture");
      await utimes(fileOf(recorded), day, day);
      const before = (await readdir(uploads)).sort();

      const { stdout } = await list();
      expect(stdout.trim().split("\n")).toEqual([
        ...[
          `${picture}  7 bytes  ${day.toISOString()}`,
          `${document}  9 bytes  ${day.toISOString()}`,
        ].sort(),
        "Files without a record: 2, 16 bytes in all",
        "Other names in the folder: 1",
      ]);
      expect((await readdir(uploads)).sort()).toEqual(before);
      await expectKept(recorded, true);
    });

    it.each([
      ["is not set", () => ({})],
      [
        "names a folder that is not there",
        () => ({ UPLOAD_ROOT: path.join(uploads, "not-mounted") }),
      ],
    ])("lists nothing when UPLOAD_ROOT %s", async (problem, env) => {
      await expect(list(env())).rejects.toMatchObject({
        code: 1,
        stdout: "",
        stderr: expect.stringContaining(`UPLOAD_ROOT ${problem}`),
      });
    });

    it("removes a file it may not read", async () => {
      const unreadable = await logo(guest);
      await chmod(fileOf(unreadable), 0o000);
      await runs();
      await expectKept(unreadable, false);
    });

    it("removes the row of a file that is already gone", async () => {
      const missing = await logo(guest);
      await rm(fileOf(missing));
      const { counted } = await runs();
      await expectKept(missing, false);
      expect(counted.unlinkedUploads).toBe(1);
    });

    it.each([
      ["is not set", () => ({})],
      [
        "names a folder that is not there",
        () => ({ UPLOAD_ROOT: path.join(uploads, "not-mounted") }),
      ],
    ])(
      "keeps Rules and uploads but not expired logins when UPLOAD_ROOT %s",
      async (problem, env) => {
        const { old, current } = await draftWithReplacedLogo();
        const guestRule = await ruleWith({}, { createdAt: ago(31 * DAY) });
        const picture = await logo(guest, { ruleId: guestRule.id });
        const expired = { tokenHash: `expired-${mark}`, expiresAt: ago(DAY) };
        await prisma.magicLinkToken.create({ data: { ...expired, email } });
        await prisma.session.create({
          data: { ...expired, userId: await accountId() },
        });

        await expect(dailyJob(env())).rejects.toMatchObject({
          code: 1,
          stderr: expect.stringContaining(`UPLOAD_ROOT ${problem}`),
        });

        await expectKept(old, true);
        await expectKept(current, true);
        await expectKept(picture, true);
        expect(await ownerOf(guestRule.id)).toBeNull();
        const where = { tokenHash: expired.tokenHash };
        expect(await prisma.magicLinkToken.count({ where })).toBe(0);
        expect(await prisma.session.count({ where })).toBe(0);
      },
    );

    /** Every row of every table, and the files. */
    async function everything() {
      const tables = await prisma.$queryRaw<{ name: string }[]>`
        SELECT tablename::text AS name FROM pg_tables
        WHERE schemaname = 'public' ORDER BY 1`;
      const rows: Record<string, unknown> = {};
      for (const { name } of tables) {
        [rows[name]] = await prisma.$queryRawUnsafe<unknown[]>(
          `SELECT count(*)::int, md5(string_agg(t::text, ',' ORDER BY t::text))
           FROM "${name}" AS t`,
        );
      }
      return { rows, files: (await readdir(uploads)).sort() };
    }

    const idsOfAll = async () => ({
      Rule: (await prisma.publishedRule.findMany()).map((rule) => rule.id),
      File: (await prisma.upload.findMany()).map((upload) => upload.id),
    });

    /** What the cleanup deletes and what it keeps, at least one of each kind. */
    async function someOfEach() {
      const { old: replaced } = await draftWithReplacedLogo();
      const userId = await accountId();
      const createdAt = ago(31 * DAY);
      const [inOldLink, inOldRule, inRule, inLink, unused] = [
        await logo(guest),
        await logo(guest),
        await logo(guest),
        await logo(guest),
        await logo(guest),
      ];
      await logo(guest, { createdAt: new Date() });

      for (const [name, expiresAt] of [
        ["old", ago(DAY)],
        ["new", ago(-DAY)],
      ] as const) {
        const row = { tokenHash: `${name}-${mark}`, expiresAt };
        await prisma.session.create({ data: { ...row, userId } });
        await prisma.magicLinkToken.create({
          data: {
            ...row,
            email,
            draftPayload: draftWith(name === "old" ? inOldLink : inLink),
          },
        });
      }
      await prisma.emailChangeToken.create({
        data: {
          userId,
          newEmail: `new-${email}`,
          tokenHash: `change-${mark}`,
          expiresAt: ago(DAY),
        },
      });
      for (const age of [300 * DAY, 400 * DAY]) {
        await prisma.workshopInquiry.create({
          data: {
            challenges: [],
            organizationName: `Fern Hall ${mark}`,
            organizationKind: "other",
            memberCount: "1-10",
            contactName: "Maya",
            email,
            sourcePage: "/workshops",
            routeSuggestion: "workshop",
            largeOrganization: false,
            createdAt: ago(age),
          },
        });
      }

      const oldRule = await ruleWith(documentWith(inOldRule), { createdAt });
      const own = await logo(guest, { ruleId: oldRule.id });
      const shown = await logo(guest, { ruleId: oldRule.id });
      await ruleWith(documentWith(shown), { userId });
      await ruleWith(documentWith(inRule));
      await ruleWith({}, { createdAt, seeded: true });
      await ruleWith({}, { createdAt, visibility: "public_and_featured" });

      const waiting = await ruleWith(
        {},
        { userId, deletingSince: ago(31 * DAY) },
      );
      await prisma.ruleStakeholder.create({
        data: { ruleId: waiting.id, email, inviteTokenHash: `wait-${mark}` },
      });
      for (const ruleId of [waiting.id, `gone-${mark}`]) {
        await prisma.deletedRuleCopy.create({
          data: {
            ruleId,
            title: `Fern Hall ${mark}`,
            filename: "fern-hall.pdf",
            expiresAt: ago(DAY),
          },
        });
      }
      await prisma.deletedRuleInvite.createMany({
        data: [
          { tokenHash: `long-${mark}`, deletedAt: ago(31 * DAY) },
          { tokenHash: `just-${mark}`, deletedAt: ago(DAY) },
        ],
      });
      return {
        Rule: [oldRule.id],
        File: [replaced, inOldLink, inOldRule, unused, own].sort(),
      };
    }

    afterEach(async () => {
      const mine = { contains: mark };
      await prisma.workshopInquiry.deleteMany({ where: { email: mine } });
      await prisma.deletedRuleCopy.deleteMany({ where: { title: mine } });
      await prisma.deletedRuleInvite.deleteMany({
        where: { tokenHash: mine },
      });
    });

    it("lists what the next run deletes, and changes nothing", async () => {
      const going = await someOfEach();
      const kept = await prisma.publishedRule.count({
        where: {
          deletingSince: null,
          OR: [{ seeded: true }, { visibility: "public_and_featured" }],
        },
      });
      const before = await everything();

      const { stdout } = await dailyJob({ UPLOAD_ROOT: uploads }, "--list");
      expect(await everything()).toEqual(before);
      expect(stdout).not.toContain(mark);

      const lines = stdout.trim().split("\n");
      const listed = (kind: string) =>
        lines
          .filter((line) => line.startsWith(`${kind}  `))
          .map((line) => line.split("  ")[1])
          .sort();
      expect({ Rule: listed("Rule"), File: listed("File") }).toEqual(going);
      for (const { id, createdAt } of [
        ...(await prisma.publishedRule.findMany({
          where: { id: { in: going.Rule } },
        })),
        ...(await prisma.upload.findMany({
          where: { id: { in: going.File } },
        })),
      ]) {
        expect(stdout).toContain(`  ${id}  ${createdAt.toISOString()}\n`);
      }
      expect(kept).toBeGreaterThanOrEqual(2);
      expect(lines.at(-1)).toBe(
        `Seeded or featured Rules, always kept: ${kept}`,
      );

      const all = await idsOfAll();
      const { scope, now, ...counted } = (await runs()).counted;
      expect({ scope, now: typeof now }).toEqual({
        scope: "global",
        now: "string",
      });
      for (const [kind, count] of Object.entries(counted)) {
        expect(count, kind).toBeGreaterThan(0);
        expect(lines).toContain(`${kind}: ${count}`);
      }
      const left = await idsOfAll();
      const gone = (kind: "Rule" | "File") =>
        all[kind].filter((id) => !left[kind].includes(id)).sort();
      expect({ Rule: gone("Rule"), File: gone("File") }).toEqual(going);

      const after = await dailyJob({ UPLOAD_ROOT: uploads }, "--list");
      expect(after.stdout.trim().split("\n").slice(1, -1)).toEqual(
        Object.keys(counted).map((kind) => `${kind}: 0`),
      );
    });

    it("lists no Rules and files without an upload folder, and says why", async () => {
      await someOfEach();
      const before = await everything();
      await expect(dailyJob({}, "--list")).rejects.toMatchObject({
        code: 1,
        stdout: expect.stringMatching(
          /sessions: 1\n[^]*unlinkedUploads: 0\nownerlessRules: 0\nSeeded/,
        ),
        stderr: expect.stringContaining("UPLOAD_ROOT is not set"),
      });
      expect(await everything()).toEqual(before);
    });

    describe("with EXPIRED_CLEANUP_PAUSED", () => {
      const paused = () => ({
        UPLOAD_ROOT: uploads,
        EXPIRED_CLEANUP_PAUSED: "true",
      });

      it("deletes nothing when it is true, and says so", async () => {
        await someOfEach();
        const before = await everything();
        expect(await dailyJob(paused())).toEqual({
          stdout: "EXPIRED_CLEANUP_PAUSED is true, so nothing was deleted.\n",
          stderr: "",
        });
        expect(await everything()).toEqual(before);
      });

      it("still lists, and still deletes one account's expired sessions", async () => {
        const going = await someOfEach();
        const { stdout } = await dailyJob(paused(), "--list");
        for (const id of [...going.Rule, ...going.File]) {
          expect(stdout).toContain(id);
        }
        const before = await idsOfAll();
        const one = await dailyJob(paused(), await accountId());
        expect(JSON.parse(one.stdout)).toMatchObject({ pruned: 1 });
        expect(await idsOfAll()).toEqual(before);
      });

      it.each(["", "false", "TRUE", "True", "1", " true"])(
        "deletes as before when it is %j",
        async (value) => {
          const unused = await logo(guest);
          const { stdout } = await dailyJob({
            UPLOAD_ROOT: uploads,
            EXPIRED_CLEANUP_PAUSED: value,
          });
          expect(JSON.parse(stdout)).toMatchObject({ unlinkedUploads: 1 });
          await expectKept(unused, false);
        },
      );
    });

    it.each([[["--lst"]], [["--list", "now"]], [["someone", "--list"]]])(
      "deletes nothing when it is given %j",
      async (args) => {
        const unused = await logo(guest);
        await expect(
          dailyJob({ UPLOAD_ROOT: uploads }, ...args),
        ).rejects.toMatchObject({ code: 1, stdout: "" });
        await expectKept(unused, true);
      },
    );
  });
});
