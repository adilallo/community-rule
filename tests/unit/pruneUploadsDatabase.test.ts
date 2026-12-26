import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteDiskFilesForUploadIds } from "../../lib/server/uploads/deleteUploadedFiles";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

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

  beforeAll(async () => {
    db = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    uploads = mkdtempSync(path.join(tmpdir(), "prune-uploads-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    // Refuses before a test writes anything.
    await onThrowawayDatabase(db, databaseUrl, async () => {});
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    rmSync(uploads, { recursive: true, force: true });
    try {
      // Runs after a refused start too, so it checks again.
      await onThrowawayDatabase(db, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({ where: { id: { in: rules } } });
        await tx.upload.deleteMany({ where: { id: { in: files } } });
        await tx.magicLinkToken.deleteMany({
          where: { email: "wren@example.org" },
        });
      });
    } finally {
      await db.$disconnect();
    }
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
    onThrowawayDatabase(db, databaseUrl, (tx) =>
      pruneExpiredRecords(tx, new Date(), {
        deleteUploadFiles: deleteDiskFilesForUploadIds,
      }),
    );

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
