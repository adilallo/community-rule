import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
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
import type { CreateFlowState } from "../../app/(app)/create/types";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();
const sendInviteMock = vi.fn();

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
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
}));

import { prisma } from "../../lib/server/db";
import {
  DELETE as DELETE_DRAFT,
  GET as OPEN_DRAFT,
  PUT as SAVE_DRAFT,
} from "../../app/api/drafts/me/route";
import { POST as PUBLISH } from "../../app/api/rules/route";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { answersVersion } from "../../lib/create/finishedAnswers";

/**
 * Which saved draft goes away with a finish, against stored rows and real
 * files. One test adds a trigger to a shared table: use a throwaway database.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Drafts after a finish on Postgres", () => {
  const ROSA = "rosa@example.org";
  let owner: { id: string; email: string };
  let uploads: string;
  let slowDelete: string;
  let lastSave: string | undefined;

  function request(method: string, url: string, body?: unknown) {
    return new NextRequest(`https://x.test${url}`, {
      method,
      headers: { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  /** The page names its last save. Without it the next one is refused. */
  async function save(state: CreateFlowState) {
    const payload = { serverDraftRevision: lastSave, ...state };
    const res = await SAVE_DRAFT(
      request("PUT", "/api/drafts/me", { payload }),
      undefined,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      draft: { updatedAt: string } | null;
      alreadyFinished?: boolean;
    };
    lastSave = body.draft?.updatedAt ?? lastSave;
    return body;
  }

  async function reopen(): Promise<CreateFlowState | null> {
    const res = await OPEN_DRAFT(request("GET", "/api/drafts/me"), undefined);
    const { draft } = await res.json();
    return draft?.payload ?? null;
  }

  /** What the page sends: the Rule, the people and the draft it came from. */
  function finish(
    state: CreateFlowState,
    { revision, emails = [ROSA] }: { revision?: string; emails?: string[] } = {},
  ) {
    const built = buildPublishPayload(state);
    if (built.ok === false) throw new Error(built.error);
    const { title, summary, document } = built;
    return PUBLISH(
      request("POST", "/api/rules", {
        title,
        summary,
        document,
        ...(emails.length > 0 ? { stakeholderEmails: emails } : {}),
        draft: { revision, answers: answersVersion(state) },
      }),
      undefined,
    );
  }

  const deleteDraft = (query = "") =>
    DELETE_DRAFT(request("DELETE", `/api/drafts/me${query}`), undefined);

  const filePath = (id: string) => path.join(uploads, `${id}.png`);

  async function uploadedPicture() {
    const id = randomUUID();
    writeFileSync(filePath(id), "picture");
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.upload.create({
        data: {
          id,
          mimeType: "image/png",
          byteLength: 7,
          purpose: "communityAvatar",
          userId: owner.id,
        },
      }),
    );
    return { id, url: `/api/uploads/${id}` };
  }

  async function expectPicture(id: string, kept: boolean) {
    expect(await prisma.upload.count({ where: { id } })).toBe(kept ? 1 : 0);
    expect(existsSync(filePath(id))).toBe(kept);
  }

  /** Holds every mail until the test decides how it went. */
  function holdMails() {
    let settle!: { sent: () => void; failed: () => void };
    const held = new Promise<void>((resolve, reject) => {
      settle = { sent: resolve, failed: () => reject(new Error("refused")) };
    });
    held.catch(() => undefined);
    sendInviteMock.mockReturnValue(held);
    return settle;
  }

  const mailStarted = () =>
    vi.waitFor(() => expect(sendInviteMock).toHaveBeenCalled(), 5_000);

  const answers = (over: Partial<CreateFlowState> = {}): CreateFlowState => ({
    title: "Juniper Street Food Share",
    communityContext: "We share meals.",
    currentStep: "confirm-stakeholders",
    stakeholderEmails: [ROSA],
    ...over,
  });

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    uploads = mkdtempSync(path.join(tmpdir(), "draft-cleanup-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    const suffix = randomUUID().slice(0, 8);
    lastSave = undefined;
    slowDelete = `test_slow_${suffix}`;
    owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.create({ data: owner }),
    );
    getSessionUserMock.mockResolvedValue(owner);
    sendInviteMock.mockReset();
    sendInviteMock.mockResolvedValue(undefined);

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.$executeRawUnsafe(
          `DROP FUNCTION IF EXISTS ${slowDelete}() CASCADE`,
        );
        await tx.upload.deleteMany({ where: { userId: owner.id } });
        await tx.publishedRule.deleteMany({ where: { userId: owner.id } });
        await tx.user.deleteMany({ where: { id: owner.id } });
      }),
    );
  });

  afterEach(() => {
    try {
      rmSync(uploads, { recursive: true, force: true });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  afterAll(() => prisma.$disconnect());

  it("keeps a draft and its file saved while the mails were going out", async () => {
    const first = answers();
    const { draft } = await save(first);
    const mails = holdMails();
    const finishing = finish(first, { revision: draft?.updatedAt });
    await mailStarted();

    const picture = await uploadedPicture();
    const newer = answers({
      communityContext: "We share meals and tools.",
      communityAvatarUrl: picture.url,
      lastFinish: answersVersion(first),
      serverDraftRevision: draft?.updatedAt,
    });
    expect((await save(newer)).draft).not.toBeNull();
    mails.sent();
    expect((await finishing).status).toBe(200);

    expect(await reopen()).toMatchObject({
      communityContext: "We share meals and tools.",
      communityAvatarUrl: picture.url,
    });
    await expectPicture(picture.id, true);
  });

  it("clears an unchanged draft with the files nothing uses, and keeps the Rule's picture", async () => {
    const replaced = await uploadedPicture();
    const picture = await uploadedPicture();
    await save(answers({ communityAvatarUrl: replaced.url }));
    const state = answers({ communityAvatarUrl: picture.url });
    const { draft } = await save(state);

    // The answers changed on the page since the save, so only the time matches.
    const res = await finish(
      { ...state, communityContext: "We share meals and tools." },
      { revision: draft?.updatedAt },
    );

    const { rule } = await res.json();
    expect(await reopen()).toBeNull();
    await expectPicture(replaced.id, false);
    await expectPicture(picture.id, true);
    expect(
      await prisma.upload.findUnique({ where: { id: picture.id } }),
    ).toMatchObject({ ruleId: rule.id, draftId: null });
  });

  it.each(["finished", "deleted"])(
    "keeps a file that another Rule shows when the draft is %s",
    async (end) => {
      const replaced = await uploadedPicture();
      const picture = await uploadedPicture();
      await save(answers({ communityAvatarUrl: replaced.url }));
      const state = answers({ communityAvatarUrl: picture.url });
      const { draft } = await save(state);
      const other = await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.publishedRule.create({
          data: {
            title: "Harbor Repair Circle",
            document: { communityAvatarUrl: replaced.url },
          },
        }),
      );
      try {
        const res =
          end === "finished"
            ? await finish(state, { revision: draft?.updatedAt })
            : await deleteDraft();

        expect(res.status).toBe(200);
        expect(await reopen()).toBeNull();
        await expectPicture(replaced.id, true);
        expect(
          await prisma.upload.findUnique({ where: { id: replaced.id } }),
        ).toMatchObject({ ruleId: null, draftId: null });
        await expectPicture(picture.id, end === "finished");
      } finally {
        await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.publishedRule.delete({ where: { id: other.id } }),
        );
      }
    },
  );

  it("clears an unchanged draft after every mail failed", async () => {
    sendInviteMock.mockRejectedValue(new Error("refused"));
    const state = answers();
    const { draft } = await save(state);

    const res = await finish(state, { revision: draft?.updatedAt });

    expect((await res.json()).failedEmails).toEqual([ROSA]);
    expect(await reopen()).toBeNull();
  });

  it("clears the same answers when they were saved again after Finish", async () => {
    const state = answers();
    const { draft } = await save(state);
    const mails = holdMails();
    const finishing = finish(state, { revision: draft?.updatedAt });
    await mailStarted();
    // A page from before this version sends no `lastFinish`, so it is stored.
    const again = await save({ ...state, currentStep: "final-review" });
    expect(again.draft?.updatedAt).not.toBe(draft?.updatedAt);
    mails.sent();
    await finishing;

    expect(await reopen()).toBeNull();
  });

  it("does not put finished answers back when they are saved after everything ended", async () => {
    const state = answers();
    const { draft } = await save(state);
    await finish(state, { revision: draft?.updatedAt });

    const late = { ...state, lastFinish: answersVersion(state) };
    expect(await save(late)).toEqual({ draft: null, alreadyFinished: true });
    expect(await reopen()).toBeNull();

    // Without a Rule of these answers, the same save is an ordinary draft.
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.deleteMany({ where: { userId: owner.id } }),
    );
    expect((await save(late)).draft).not.toBeNull();
  });

  it("leaves a newer draft alone when the finished answers are saved late", async () => {
    const state = answers();
    const { draft } = await save(state);
    await finish(state, { revision: draft?.updatedAt });
    await save(answers({ title: "Harbor Repair Circle" }));

    await save({
      ...state,
      lastFinish: answersVersion(state),
      serverDraftRevision: draft?.updatedAt,
    });

    expect(await reopen()).toMatchObject({ title: "Harbor Repair Circle" });
  });

  describe("when Finish is pressed again after a lost answer", () => {
    it("keeps a newer draft and clears an unchanged one", async () => {
      const state = answers();
      const { draft } = await save(state);
      const revision = draft?.updatedAt;
      await finish(state, { revision });
      const picture = await uploadedPicture();
      const newer = answers({
        communityContext: "Newer words.",
        communityAvatarUrl: picture.url,
      });
      await save(newer);

      const kept = await finish(state, { revision });
      expect((await kept.json()).alreadySaved).toBe(true);
      expect(await reopen()).toMatchObject({ communityContext: "Newer words." });
      await expectPicture(picture.id, true);

      await save(state);
      const cleared = await finish(state, { revision });
      expect((await cleared.json()).alreadySaved).toBe(true);
      expect(await reopen()).toBeNull();
      await expectPicture(picture.id, false);
    });

    it("does the same when the second press meets the first one saving", async () => {
      const state = answers();
      const { draft } = await save(state);
      const revision = draft?.updatedAt;
      const presses = [
        finish(state, { revision, emails: [] }),
        finish(state, { revision, emails: [] }),
      ];
      const bodies = await Promise.all(
        presses.map(async (press) => (await press).json()),
      );
      expect(bodies.filter((body) => body.alreadySaved)).toHaveLength(1);
      expect(await reopen()).toBeNull();

      await save(answers({ communityContext: "Newer words." }));
      await finish(state, { revision, emails: [] });
      expect(await reopen()).toMatchObject({ communityContext: "Newer words." });
    });
  });

  it("removes only the save the browser names", async () => {
    const picture = await uploadedPicture();
    const { draft } = await save(answers());
    const revision = encodeURIComponent(draft?.updatedAt ?? "");
    const newer = await save(answers({ communityAvatarUrl: picture.url }));

    expect((await deleteDraft(`?revision=${revision}`)).status).toBe(200);
    expect(await reopen()).toMatchObject({ communityAvatarUrl: picture.url });
    await expectPicture(picture.id, true);

    expect((await deleteDraft("?revision=yesterday")).status).toBe(400);
    expect(await reopen()).not.toBeNull();

    const latest = encodeURIComponent(newer.draft?.updatedAt ?? "");
    expect((await deleteDraft(`?revision=${latest}`)).status).toBe(200);
    expect(await reopen()).toBeNull();
    await expectPicture(picture.id, false);
  });

  it("keeps the draft when Finish does not say which one it used", async () => {
    await save(answers());
    const built = buildPublishPayload(answers());
    if (built.ok === false) throw new Error(built.error);
    const { title, summary, document } = built;
    const res = await PUBLISH(
      request("POST", "/api/rules", { title, summary, document }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await reopen()).not.toBeNull();
  });

  it("deletes whatever is there on Start fresh", async () => {
    const picture = await uploadedPicture();
    await save(answers());
    await save(answers({ communityAvatarUrl: picture.url }));

    expect((await deleteDraft()).status).toBe(200);
    expect((await deleteDraft()).status).toBe(200);

    expect(await reopen()).toBeNull();
    await expectPicture(picture.id, false);
  });

  it("keeps the row of a file it cannot delete, for the daily cleanup", async () => {
    const picture = await uploadedPicture();
    await save(answers({ communityAvatarUrl: picture.url }));
    rmSync(filePath(picture.id));
    mkdirSync(filePath(picture.id));

    expect((await deleteDraft()).status).toBe(200);

    expect(await reopen()).toBeNull();
    await expectPicture(picture.id, true);
    expect(
      await prisma.upload.findUnique({ where: { id: picture.id } }),
    ).toMatchObject({ ruleId: null, draftId: null });
  });

  it("lets a save that lands during the cleanup win, with the files both use", async () => {
    const shared = await uploadedPicture();
    const old = await uploadedPicture();
    await save(answers({ communityAvatarUrl: old.url }));
    const state = answers({ communityAvatarUrl: shared.url });
    const { draft } = await save(state);
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.$executeRawUnsafe(
        `CREATE FUNCTION ${slowDelete}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_sleep(0.6); RETURN OLD; END $$`,
      );
      await tx.$executeRawUnsafe(
        `CREATE TRIGGER ${slowDelete} BEFORE DELETE ON "RuleDraft" FOR EACH ROW WHEN (OLD."userId" = '${owner.id}') EXECUTE FUNCTION ${slowDelete}()`,
      );
    });

    const cleaning = deleteDraft(
      `?revision=${encodeURIComponent(draft?.updatedAt ?? "")}`,
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    const newer = answers({
      communityContext: "Saved during the cleanup.",
      communityAvatarUrl: shared.url,
    });
    expect((await save(newer)).draft).not.toBeNull();
    expect((await cleaning).status).toBe(200);

    expect(await reopen()).toMatchObject({
      communityContext: "Saved during the cleanup.",
    });
    await expectPicture(shared.id, true);
    await expectPicture(old.id, false);
  });

  it("keeps the draft and every file when the cleanup fails", async () => {
    const picture = await uploadedPicture();
    await save(answers({ communityAvatarUrl: picture.url }));
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.$executeRawUnsafe(
        `CREATE FUNCTION ${slowDelete}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
      );
      await tx.$executeRawUnsafe(
        `CREATE TRIGGER ${slowDelete} BEFORE DELETE ON "RuleDraft" FOR EACH ROW WHEN (OLD."userId" = '${owner.id}') EXECUTE FUNCTION ${slowDelete}()`,
      );
    });

    expect((await deleteDraft()).status).toBe(500);

    expect(await reopen()).not.toBeNull();
    await expectPicture(picture.id, true);
    expect(
      (await prisma.upload.findUniqueOrThrow({ where: { id: picture.id } }))
        .draftId,
    ).not.toBeNull();
  });
});
