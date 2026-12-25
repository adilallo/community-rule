import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteDiskFilesForUploadIds } from "../../lib/server/uploads/deleteUploadedFiles";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

/**
 * Which uploaded files the daily cleanup removes, against stored rows and real
 * files. It cleans the whole database: use a throwaway one.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Uploaded files in the cleanup", () => {
  let db: PrismaClient;
  let uploads: string;
  const old = new Date("2026-01-01T00:00:00.000Z");
  const rules: string[] = [];
  const files: string[] = [];

  beforeAll(() => {
    if (!["127.0.0.1", "localhost"].includes(new URL(databaseUrl).hostname)) {
      throw new Error("TEST_DATABASE_URL must be a local database");
    }
    db = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    uploads = mkdtempSync(path.join(tmpdir(), "prune-uploads-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await db.publishedRule.deleteMany({ where: { id: { in: rules } } });
    await db.upload.deleteMany({ where: { id: { in: files } } });
    await db.magicLinkToken.deleteMany({
      where: { email: "wren@example.org" },
    });
    await db.$disconnect();
    rmSync(uploads, { recursive: true, force: true });
  });

  const filePath = (id: string) => path.join(uploads, `${id}.png`);

  async function picture(ruleId: string | null = null): Promise<string> {
    const id = randomUUID();
    files.push(id);
    writeFileSync(filePath(id), "picture");
    await db.upload.create({
      data: {
        id,
        mimeType: "image/png",
        byteLength: 7,
        purpose: "communityAvatar",
        ruleId,
        createdAt: old,
      },
    });
    return id;
  }

  const showing = (id: string) => ({
    meta: { logo: `/api/uploads/${id.toUpperCase()}` },
  });

  async function rule(document: object, guest = false): Promise<string> {
    const row = await db.publishedRule.create({
      data: {
        title: "Juniper Street Food Share",
        document,
        seeded: !guest,
        createdAt: old,
      },
    });
    rules.push(row.id);
    return row.id;
  }

  const clean = () =>
    pruneExpiredRecords(db, new Date(), {
      deleteUploadFiles: deleteDiskFilesForUploadIds,
    });

  const isKept = async (id: string) => {
    const row = await db.upload.findUnique({ where: { id } });
    expect(existsSync(filePath(id))).toBe(row !== null);
    return row !== null;
  };

  it("removes a file nobody uses and keeps one a Rule or a login link shows", async () => {
    const unused = await picture();
    const inRule = await picture();
    const inLoginLink = await picture();
    await rule(showing(inRule));
    await db.magicLinkToken.create({
      data: {
        email: "wren@example.org",
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60_000),
        draftPayload: showing(inLoginLink),
      },
    });

    await clean();

    expect(await isKept(unused)).toBe(false);
    expect(await isKept(inRule)).toBe(true);
    expect(await isKept(inLoginLink)).toBe(true);
  });

  it("keeps a picture of an old guest Rule that another Rule still shows", async () => {
    const guest = await rule({}, true);
    const shared = await picture(guest);
    const own = await picture(guest);
    await db.publishedRule.update({
      where: { id: guest },
      data: { document: { a: showing(shared), b: showing(own) } },
    });
    await rule(showing(shared));

    await clean();

    expect(await db.publishedRule.count({ where: { id: guest } })).toBe(0);
    expect(await isKept(own)).toBe(false);
    expect(await isKept(shared)).toBe(true);
  });
});
