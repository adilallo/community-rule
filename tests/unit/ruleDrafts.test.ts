import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueMock = vi.fn();
const deleteManyMock = vi.fn();
const deleteUploadsForDraftMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    ruleDraft: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      deleteMany: (...args: unknown[]) => deleteManyMock(...args),
    },
  },
}));

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteUploadsForDraft: (...args: unknown[]) =>
    deleteUploadsForDraftMock(...args),
}));

import { deleteRuleDraftForUser } from "../../lib/server/ruleDrafts";

describe("deleteRuleDraftForUser", () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    deleteManyMock.mockReset();
    deleteUploadsForDraftMock.mockReset();
  });

  it("removes the draft and files still tied to it", async () => {
    findUniqueMock.mockResolvedValueOnce({ id: "draft-1" });
    deleteUploadsForDraftMock.mockResolvedValueOnce(undefined);
    deleteManyMock.mockResolvedValueOnce({ count: 1 });

    await deleteRuleDraftForUser("user-1");

    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      select: { id: true },
    });
    expect(deleteUploadsForDraftMock).toHaveBeenCalledWith("draft-1");
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });

  it("still deletes when there is no draft row", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    deleteManyMock.mockResolvedValueOnce({ count: 0 });

    await deleteRuleDraftForUser("user-1");

    expect(deleteUploadsForDraftMock).not.toHaveBeenCalled();
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });
});
