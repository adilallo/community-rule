import { beforeEach, describe, expect, it, vi } from "vitest";

const findManyMock = vi.fn();
const updateManyMock = vi.fn();
const browserHoldsUploadGrantMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    upload: {
      findMany: (...args: unknown[]) => findManyMock(...args),
      updateMany: (...args: unknown[]) => updateManyMock(...args),
    },
  },
}));

vi.mock("../../lib/server/uploads/uploadGrantCookie", () => ({
  browserHoldsUploadGrant: (...args: unknown[]) =>
    browserHoldsUploadGrantMock(...args),
}));

import { prisma } from "../../lib/server/db";
import {
  claimUploadsForDraft,
  linkUploadsToDraft,
  linkUploadsToRule,
  uploadIdsForLoginLink,
} from "../../lib/server/uploads/linkUploads";

const OWNED = "550e8400-e29b-41d4-a716-446655440000";
const FOREIGN = "550e8400-e29b-41d4-a716-446655440001";
const UNOWNED = "550e8400-e29b-41d4-a716-446655440002";

beforeEach(() => {
  findManyMock.mockReset();
  updateManyMock.mockReset();
  browserHoldsUploadGrantMock.mockReset();
  updateManyMock.mockResolvedValue({ count: 0 });
  browserHoldsUploadGrantMock.mockResolvedValue(false);
});

describe("linkUploadsToRule", () => {
  it("does not query when the document names no uploads", async () => {
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { text: "none" },
      userId: "user-1",
    });
    expect(findManyMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not take a file already linked to another Rule", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: OWNED,
        userId: "user-1",
        ruleId: "rule-other",
        draftId: null,
      },
    ]);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { logo: `/api/uploads/${OWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not take another account's unlinked file", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: FOREIGN,
        userId: "user-2",
        ruleId: null,
        draftId: null,
      },
    ]);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { logo: `/api/uploads/${FOREIGN}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("links this account's unlinked file and skips a foreign one named beside it", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: OWNED,
        userId: "user-1",
        ruleId: null,
        draftId: "draft-1",
      },
      {
        id: FOREIGN,
        userId: "user-2",
        ruleId: "rule-other",
        draftId: null,
      },
    ]);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: {
        logo: `/api/uploads/${OWNED}`,
        other: `/api/uploads/${FOREIGN}`,
      },
      userId: "user-1",
    });
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: [OWNED] },
        }),
        data: expect.objectContaining({
          ruleId: "rule-1",
          draftId: null,
          userId: "user-1",
        }),
      }),
    );
  });

  it("links an unowned file when this browser holds the grant", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: UNOWNED,
        userId: null,
        ruleId: null,
        draftId: null,
      },
    ]);
    browserHoldsUploadGrantMock.mockResolvedValueOnce(true);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { logo: `/api/uploads/${UNOWNED}` },
      userId: "user-1",
    });
    expect(browserHoldsUploadGrantMock).toHaveBeenCalledWith(UNOWNED);
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: [UNOWNED] },
        }),
      }),
    );
  });

  it("does not take an unowned file without a grant", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: UNOWNED,
        userId: null,
        ruleId: null,
        draftId: null,
      },
    ]);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { logo: `/api/uploads/${UNOWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("may restamp files already on this Rule", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: OWNED,
        userId: null,
        ruleId: "rule-1",
        draftId: null,
      },
    ]);
    await linkUploadsToRule({
      ruleId: "rule-1",
      document: { logo: `/api/uploads/${OWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: [OWNED] },
        }),
        data: expect.objectContaining({
          ruleId: "rule-1",
          userId: "user-1",
        }),
      }),
    );
  });
});

describe("linkUploadsToDraft", () => {
  it("does not take a file already on a Rule", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: OWNED,
        userId: "user-1",
        ruleId: "rule-1",
        draftId: null,
      },
    ]);
    await linkUploadsToDraft({
      draftId: "draft-1",
      payload: { logo: `/api/uploads/${OWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not take a file linked to another draft", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: FOREIGN,
        userId: "user-2",
        ruleId: null,
        draftId: "draft-other",
      },
    ]);
    await linkUploadsToDraft({
      draftId: "draft-1",
      payload: { logo: `/api/uploads/${FOREIGN}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("links this account's unlinked file", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: OWNED,
        userId: "user-1",
        ruleId: null,
        draftId: null,
      },
    ]);
    await linkUploadsToDraft({
      draftId: "draft-1",
      payload: { logo: `/api/uploads/${OWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: [OWNED] },
        }),
        data: {
          draftId: "draft-1",
          userId: "user-1",
        },
      }),
    );
  });

  it("does not stop the save when the files cannot be linked", async () => {
    findManyMock.mockRejectedValueOnce(new Error("database"));
    await linkUploadsToDraft({
      draftId: "draft-1",
      payload: { logo: `/api/uploads/${OWNED}` },
      userId: "user-1",
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });
});

describe("claimUploadsForDraft", () => {
  it("links an unowned file from the login link without a grant, and no other", async () => {
    const unowned = { userId: null, ruleId: null, draftId: null };
    findManyMock.mockResolvedValueOnce([
      { id: UNOWNED, ...unowned },
      { id: FOREIGN, ...unowned },
    ]);
    await claimUploadsForDraft(prisma, {
      draftId: "draft-1",
      payload: [`/api/uploads/${UNOWNED}`, `/api/uploads/${FOREIGN}`],
      userId: "user-1",
      linkUploadIds: [UNOWNED],
    });
    expect(updateManyMock.mock.calls[0][0].where.id).toEqual({ in: [UNOWNED] });
  });

  it.each([
    { userId: "user-2", ruleId: null, draftId: null },
    { userId: null, ruleId: "rule-other", draftId: null },
    { userId: null, ruleId: null, draftId: "draft-other" },
  ])("does not take a file from the login link once it is %o", async (row) => {
    findManyMock.mockResolvedValueOnce([{ id: UNOWNED, ...row }]);
    await claimUploadsForDraft(prisma, {
      draftId: "draft-1",
      payload: { logo: `/api/uploads/${UNOWNED}` },
      userId: "user-1",
      linkUploadIds: [UNOWNED],
    });
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("throws, so the login link that is spent with it stays usable", async () => {
    findManyMock.mockRejectedValueOnce(new Error("database"));
    await expect(
      claimUploadsForDraft(prisma, {
        draftId: "draft-1",
        payload: { logo: `/api/uploads/${UNOWNED}` },
        userId: "user-1",
        linkUploadIds: [UNOWNED],
      }),
    ).rejects.toThrow("database");
  });
});

describe("uploadIdsForLoginLink", () => {
  const unowned = { userId: null, ruleId: null, draftId: null };
  const payload = {
    communityAvatarUrl: `/api/uploads/${UNOWNED}`,
    other: `/api/uploads/${FOREIGN}`,
  };

  it("does not query when the draft names no uploads", async () => {
    expect(await uploadIdsForLoginLink({ title: "Oak" })).toEqual([]);
    expect(await uploadIdsForLoginLink(undefined)).toEqual([]);
    expect(findManyMock).not.toHaveBeenCalled();
  });

  it("takes only the files this browser uploaded", async () => {
    findManyMock.mockResolvedValueOnce([
      { id: UNOWNED, ...unowned },
      { id: FOREIGN, ...unowned },
    ]);
    browserHoldsUploadGrantMock.mockImplementation(
      async (id: string) => id === UNOWNED,
    );
    expect(await uploadIdsForLoginLink(payload)).toEqual([UNOWNED]);
  });

  it.each([{ userId: "user-1" }, { ruleId: "rule-1" }, { draftId: "draft-1" }])(
    "leaves out a file that already has %o",
    async (link) => {
      findManyMock.mockResolvedValueOnce([
        { id: UNOWNED, ...unowned, ...link },
      ]);
      browserHoldsUploadGrantMock.mockResolvedValue(true);
      expect(await uploadIdsForLoginLink(payload)).toEqual([]);
    },
  );
});
