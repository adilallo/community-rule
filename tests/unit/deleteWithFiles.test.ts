import { beforeEach, describe, expect, it, vi } from "vitest";

const steps = vi.hoisted(() => [] as string[]);
const deleteDiskFiles = vi.hoisted(() => vi.fn());
const deleteOwner = vi.hoisted(() => vi.fn());
const takenSince = vi.hoisted(() => new Set<string>());

vi.mock("../../lib/server/db", () => {
  const tx = {
    $executeRaw: async () => void steps.push("lock"),
    $queryRaw: async (sql: TemplateStringsArray) =>
      sql.join("").includes("UPDATE") ? [{ id: "f1" }, { id: "f2" }] : [],
    publishedRule: { delete: deleteOwner },
    user: { delete: deleteOwner },
    upload: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.filter((id) => !takenSince.has(id)).map((id) => ({ id })),
      deleteMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        void steps.push(`rows ${where.id.in}`),
    },
  };
  return {
    prisma: {
      $transaction: async (work: (_tx: unknown) => Promise<unknown>) => {
        const result = await work(tx);
        steps.push("commit");
        return result;
      },
    },
  };
});

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteDiskFilesForUploadIds: deleteDiskFiles,
}));

import { logger } from "../../lib/logger";
import {
  deleteAccountWithFiles,
  deleteRuleWithFiles,
} from "../../lib/server/uploads/deleteWithFiles";

/** What Postgres does with the rows is in uploadCleanupDatabase.test.ts. */
describe.each([
  ["a Rule", deleteRuleWithFiles],
  ["an account", deleteAccountWithFiles],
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
    await deleteWithFiles("x1");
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
    await expect(deleteWithFiles("x1")).rejects.toThrow("down");
    expect(deleteDiskFiles).not.toHaveBeenCalled();
  });

  it("keeps the row of a file that could not be deleted", async () => {
    deleteDiskFiles.mockResolvedValueOnce(["f2"]);
    await deleteWithFiles("x1");
    expect(steps).toContain("rows f2");
  });

  it("leaves a file that another Rule has taken since", async () => {
    takenSince.add("f1");
    await deleteWithFiles("x1");
    expect(deleteDiskFiles).toHaveBeenCalledWith(["f2"]);
  });

  it("is done even when the files fail afterwards", async () => {
    deleteDiskFiles.mockRejectedValueOnce(new Error("down"));
    await expect(deleteWithFiles("x1")).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });
});
