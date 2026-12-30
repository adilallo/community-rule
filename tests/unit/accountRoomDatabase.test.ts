import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Prisma } from "@prisma/client";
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
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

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

import { ACCOUNT_UPLOAD_BYTES } from "../../lib/server/accountCaps";
import { deleteAccount } from "../../lib/server/accountDeletion";
import { prisma } from "../../lib/server/db";
import { finishRuleDeletions } from "../../lib/server/finishRuleDeletions";
import { markRuleDeleting } from "../../lib/server/ruleDeletion";
import { saveCreateFlowUpload } from "../../lib/server/uploads/saveCreateFlowUpload";
import { lockUploads } from "../../lib/server/uploads/uploadsLock";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md). */
describe.skipIf(databaseUrl === "")("Room for files on Postgres", () => {
  const suffix = randomUUID();
  const title = `Alder Lane ${suffix}`;
  let uploads = "";
  let owner = "";
  let other = "";
  /** What one upload of the picture is stored with. */
  let size = 0;

  const upload = (userId: string | null = owner) =>
    saveCreateFlowUpload({
      purpose: "communityAvatar",
      buffer: PNG_1X1,
      userId,
    });
  const store = (userId: string, byteLength: number, ruleId?: string) =>
    prisma.upload.create({
      data: {
        id: randomUUID(),
        mimeType: "application/pdf",
        byteLength,
        purpose: "customMethodAttachment",
        userId,
        ruleId,
      },
    });
  const uploadPdf = (megabytes: number) =>
    saveCreateFlowUpload({
      purpose: "customMethodAttachment",
      buffer: Buffer.alloc(megabytes * 1024 * 1024, "%PDF-1.4 "),
      userId: owner,
    });
  /** Runs while another connection holds a lock. */
  function during<T>(
    lock: (_tx: Prisma.TransactionClient) => Promise<unknown>,
    run: () => Promise<T>,
  ) {
    return prisma.$transaction(
      async (tx) => {
        await lock(tx);
        return run();
      },
      { timeout: 15_000 },
    );
  }
  const lockOwnersRoom = (tx: Prisma.TransactionClient) =>
    tx.$executeRaw`SELECT pg_advisory_xact_lock(5, hashtext(${owner}))`;
  const untilOneUploadWaits = () =>
    vi.waitFor(async () => {
      const waiting = await prisma.$queryRaw<unknown[]>`
        SELECT 1 AS "one" FROM pg_locks
        WHERE locktype = 'advisory' AND classid = 5 AND NOT granted
          AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`;
      expect(waiting).toHaveLength(1);
    }, 5000);
  const deleteOwner = () =>
    deleteAccount(prisma, { userId: owner, origin: "https://example.org" });
  const rowsOf = (userId: string) => prisma.upload.count({ where: { userId } });

  beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));

  beforeEach(async () => {
    uploads = await mkdtemp(path.join(tmpdir(), "cr-account-room-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    [owner, other] = await Promise.all(
      ["owner", "other"].map(async (name) => {
        const user = await prisma.user.create({
          data: { email: `room-${name}-${suffix}@example.org` },
        });
        return user.id;
      }),
    );
    const first = await upload(other);
    if ("error" in first) throw new Error(first.error);
    ({ byteLength: size } = await prisma.upload.findUniqueOrThrow({
      where: { id: first.id },
    }));
  });

  // Not in afterAll, which also runs after a refusal.
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(uploads, { recursive: true, force: true });
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.upload.deleteMany({ where: { userId: { in: [owner, other] } } });
      await tx.publishedRule.deleteMany({ where: { title } });
      await tx.deletedRuleCopy.deleteMany({ where: { title } });
      await tx.user.deleteMany({ where: { id: { in: [owner, other] } } });
    });
  });

  afterAll(() => prisma.$disconnect());

  it("stores one of several uploads at once when there is room for one", async () => {
    await store(owner, ACCOUNT_UPLOAD_BYTES - size);
    const results = await Promise.all([upload(), upload(), upload(), upload()]);
    const stored = results.flatMap((result) =>
      "error" in result ? [] : [`${result.id}.png`],
    );
    expect(stored).toHaveLength(1);
    expect(results.filter((result) => "error" in result)).toEqual(
      Array(3).fill({ error: "noRoom" }),
    );
    expect(await rowsOf(owner)).toBe(2);
    // The other account's picture is the second file.
    const files = await readdir(uploads);
    expect(files).toHaveLength(2);
    expect(files).toContain(stored[0]);
  });

  it("keeps every file of an account that is over already", async () => {
    await store(owner, ACCOUNT_UPLOAD_BYTES);
    await store(owner, ACCOUNT_UPLOAD_BYTES);
    expect(await upload()).toEqual({ error: "noRoom" });
    expect(await rowsOf(owner)).toBe(2);
    expect(await upload(other)).toHaveProperty("id");
  });

  it("leaves out files on a finished Rule", async () => {
    const rule = await prisma.publishedRule.create({
      data: { userId: owner, title, document: {} },
    });
    const file = await store(owner, ACCOUNT_UPLOAD_BYTES, rule.id);
    expect(await upload()).toHaveProperty("id");
    await prisma.upload.update({
      where: { id: file.id },
      data: { ruleId: null },
    });
    expect(await upload()).toEqual({ error: "noRoom" });
  });

  it("leaves out files on a Rule that waits to be deleted", async () => {
    const rule = await prisma.publishedRule.create({
      data: { userId: owner, title, document: {} },
    });
    await store(owner, ACCOUNT_UPLOAD_BYTES, rule.id);
    await prisma.$transaction((tx) =>
      markRuleDeleting(
        tx,
        {
          ruleId: rule.id,
          updatedAt: rule.updatedAt,
          title,
          filename: "alder-lane.pdf",
          pdf: null,
        },
        [],
      ),
    );
    expect(await upload()).toHaveProperty("id");
    await finishRuleDeletions(prisma, [rule.id]);
    expect(await rowsOf(owner)).toBe(1);
  });

  it("still takes a small file after a large one was refused", async () => {
    await store(owner, 95 * 1024 * 1024);
    expect(await uploadPdf(10)).toEqual({ error: "noRoom" });
    expect(await uploadPdf(1)).toHaveProperty("id");
    expect(await rowsOf(owner)).toBe(2);
    expect(await readdir(uploads)).toHaveLength(2);
  });

  it("lets another account upload while one waits for its turn", async () => {
    const waiting = await during(lockOwnersRoom, async () => {
      const saved = upload();
      await untilOneUploadWaits();
      expect(await upload(other)).toHaveProperty("id");
      expect(await rowsOf(owner)).toBe(0);
      // In an object, or the lock would be held until the upload is done.
      return { saved };
    });
    expect(await waiting.saved).toHaveProperty("id");
  });

  it("does not wait for the daily cleanup", async () => {
    expect(await during(lockUploads, () => upload())).toHaveProperty("id");
  });

  it("keeps no file of an account deleted while its upload waits", async () => {
    const before = await readdir(uploads);
    const waiting = await during(lockOwnersRoom, async () => {
      const saved = upload().then(
        () => "stored",
        () => "refused",
      );
      await untilOneUploadWaits();
      expect(await readdir(uploads)).toHaveLength(before.length + 1);
      await deleteOwner();
      return { saved };
    });
    expect(await waiting.saved).toBe("refused");
    expect(await readdir(uploads)).toEqual(before);
  });

  it("keeps no file when an account is deleted during its uploads", async () => {
    const before = await readdir(uploads);
    const rows = await prisma.upload.count();
    await Promise.allSettled([upload(), upload(), deleteOwner(), upload()]);
    expect(await prisma.user.count({ where: { id: owner } })).toBe(0);
    expect(await readdir(uploads)).toEqual(before);
    expect(await prisma.upload.count()).toBe(rows);
  });

  it("keeps no file when Postgres refuses the row", async () => {
    const before = await readdir(uploads);
    await expect(upload(`nobody-${suffix}`)).rejects.toThrow();
    expect(await readdir(uploads)).toEqual(before);
  });
});
