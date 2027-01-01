import type { PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const steps = vi.hoisted(() => [] as string[]);
const deleteDiskFiles = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteDiskFilesForUploadIds: deleteDiskFiles,
}));

vi.mock("../../lib/server/invitedReaders", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/server/invitedReaders")>()),
  loadInvitedReaders: async () => [],
}));

vi.mock("../../lib/server/deletedRuleCopies", () => ({
  startDeletedRuleCopies: () => {},
}));

import { logger } from "../../lib/logger";
import { deleteAccount } from "../../lib/server/accountDeletion";
import { deleteFinishedRule } from "../../lib/server/ruleDeletion";

const deleteOwner = vi.fn();
const takenSince = new Set<string>();
const owner = { id: "x1", email: "ana@example.org" };
const rule = { id: "x1", updatedAt: new Date(0), deletingSince: null };

const reads = {
  publishedRule: {
    findUnique: async () => ({ ...rule, user: owner }),
    findMany: async () => [],
    delete: deleteOwner,
  },
  user: {
    findUnique: async () => ({ ...owner, rules: [] }),
    delete: deleteOwner,
  },
};

const tx = {
  ...reads,
  $executeRaw: async () => void steps.push("lock"),
  $queryRaw: async (parts: TemplateStringsArray, ...values: unknown[]) => {
    const sql = parts.join("");
    if (sql.includes('UPDATE "Upload"')) return [{ id: "f1" }, { id: "f2" }];
    if (sql.includes('FROM "Upload"')) {
      return (values[0] as string[])
        .filter((id) => !takenSince.has(id))
        .map((id) => ({ id }));
    }
    return sql.includes('FROM "User"') ? [owner] : [];
  },
  ruleStakeholder: { findMany: async () => [], deleteMany: async () => {} },
  magicLinkToken: { deleteMany: async () => {} },
  deletedRuleInvite: { createMany: async () => {} },
  upload: {
    deleteMany: async ({ where }: { where: { id: { in: string[] } } }) =>
      void steps.push(`rows ${where.id.in}`),
  },
};

const db = {
  ...reads,
  $transaction: async (work: (_tx: unknown) => Promise<unknown>) => {
    const result = await work(tx);
    steps.push("commit");
    return result;
  },
} as unknown as PrismaClient;

const origin = "https://x.test";

/** What Postgres does with the rows is in uploadCleanupDatabase.test.ts. */
describe.each([
  ["a Rule", () => deleteFinishedRule(db, { ruleId: "x1", origin })],
  ["an account", () => deleteAccount(db, { userId: "x1", origin })],
])("deleting %s with its files", (_name, deleteWithFiles) => {
  beforeEach(() => {
    steps.length = 0;
    takenSince.clear();
    vi.spyOn(logger, "warn")
      .mockReset()
      .mockImplementation(() => {});
    deleteOwner.mockReset().mockImplementation(async () => {
      steps.push("owner");
    });
    deleteDiskFiles.mockReset().mockImplementation(async (ids: string[]) => {
      steps.push(`files ${ids}`);
      return ids;
    });
  });

  it("touches the files only once the owner is gone for certain", async () => {
    await deleteWithFiles();
    expect(steps).toEqual([
      "owner",
      "commit",
      "lock",
      "files f1,f2",
      "rows f1,f2",
      "commit",
    ]);
  });

  it("deletes no file when the owner cannot be deleted", async () => {
    deleteOwner.mockRejectedValueOnce(new Error("down"));
    await expect(deleteWithFiles()).rejects.toThrow("down");
    expect(deleteDiskFiles).not.toHaveBeenCalled();
  });

  it("keeps the row of a file that could not be deleted", async () => {
    deleteDiskFiles.mockResolvedValueOnce(["f2"]);
    await deleteWithFiles();
    expect(steps).toContain("rows f2");
  });

  it("leaves a file that another Rule has taken since", async () => {
    takenSince.add("f1");
    await deleteWithFiles();
    expect(deleteDiskFiles).toHaveBeenCalledWith(["f2"]);
  });

  it("is done even when the files fail afterwards", async () => {
    deleteDiskFiles.mockRejectedValueOnce(new Error("down"));
    await deleteWithFiles();
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });
});
