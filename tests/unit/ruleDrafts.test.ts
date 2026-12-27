import { beforeEach, describe, expect, it, vi } from "vitest";

/** What the module did, in order. The database's part has its own test file. */
let steps: string[] = [];
const transactionMock = vi.fn();
const queryRawMock = vi.fn();
const deleteDiskFilesMock = vi.fn();
const deleteRowsMock = vi.fn();
const findUniqueMock = vi.fn();
const deleteMock = vi.fn();

const tx = {
  $executeRaw: vi.fn(async () => {
    steps.push("lock");
    return 0;
  }),
  $queryRaw: (...args: unknown[]) => queryRawMock(...args),
  ruleDraft: {
    findUnique: (...args: unknown[]) => findUniqueMock(...args),
    delete: (...args: unknown[]) => deleteMock(...args),
  },
  upload: {
    findMany: vi.fn(async () => [{ id: "file-1" }]),
    updateMany: vi.fn(async () => ({ count: 1 })),
    deleteMany: (...args: unknown[]) => deleteRowsMock(...args),
  },
};

vi.mock("../../lib/server/db", () => ({
  prisma: { $transaction: (...args: unknown[]) => transactionMock(...args) },
}));

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteDiskFilesForUploadIds: (...args: unknown[]) =>
    deleteDiskFilesMock(...args),
}));

import { deleteRuleDraftForUser } from "../../lib/server/ruleDrafts";

const savedAt = new Date("2026-01-02T00:00:00.000Z");

describe("deleteRuleDraftForUser", () => {
  beforeEach(() => {
    steps = [];
    transactionMock.mockReset();
    transactionMock.mockImplementation(
      async (run: (_client: typeof tx) => Promise<unknown>) => {
        const result = await run(tx);
        steps.push("commit");
        return result;
      },
    );
    findUniqueMock.mockReset();
    findUniqueMock
      .mockResolvedValue(null)
      .mockResolvedValueOnce({ id: "draft-1", payload: {}, updatedAt: savedAt });
    queryRawMock.mockReset();
    queryRawMock.mockImplementation(async (sql: TemplateStringsArray) =>
      sql.join("").includes('FROM "Upload"') ? [{ id: "file-1" }] : [],
    );
    deleteMock.mockReset();
    deleteMock.mockImplementation(async () => void steps.push("draft deleted"));
    deleteDiskFilesMock.mockReset();
    deleteDiskFilesMock.mockImplementation(async (ids: string[]) => {
      steps.push("disk");
      return ids;
    });
    deleteRowsMock.mockReset();
    deleteRowsMock.mockImplementation(async () => void steps.push("file rows"));
  });

  it("touches the disk only after the draft is gone, and the file rows last", async () => {
    await deleteRuleDraftForUser("user-1", { revision: savedAt });

    expect(steps).toEqual([
      "lock",
      "lock",
      "draft deleted",
      "commit",
      "lock",
      "disk",
      "file rows",
      "commit",
    ]);
    expect(deleteDiskFilesMock).toHaveBeenCalledWith(["file-1"]);
    expect(deleteRowsMock).toHaveBeenCalledWith({
      where: { id: { in: ["file-1"] } },
    });
  });

  it("leaves the disk alone when the draft could not be deleted", async () => {
    deleteMock.mockRejectedValue(new Error("no"));

    await expect(deleteRuleDraftForUser("user-1")).rejects.toThrow("no");

    expect(deleteDiskFilesMock).not.toHaveBeenCalled();
  });

  it("deletes nothing when the draft is another save", async () => {
    await deleteRuleDraftForUser("user-1", {
      revision: new Date("2026-01-01T00:00:00.000Z"),
      answers: "other",
    });

    expect(deleteMock).not.toHaveBeenCalled();
    expect(deleteDiskFilesMock).not.toHaveBeenCalled();
  });
});
