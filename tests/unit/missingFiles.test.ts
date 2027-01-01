import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { missingFiles } from "../../lib/server/uploads/missingFiles";

const HERE = "11111111-1111-4111-8111-111111111111";
const GONE = "22222222-2222-4222-8222-222222222222";
const findMany = vi.fn();
const db = { upload: { findMany } } as unknown as Prisma.TransactionClient;

const withFiles = (...addresses: unknown[]) => ({
  sections: [],
  communityAvatarUrl: `/api/uploads/${GONE}`,
  customMethodCardFieldBlocksById: {
    own: addresses.map((assetUrl) => ({ kind: "upload", assetUrl })),
  },
});

describe("missingFiles", () => {
  beforeEach(() => void findMany.mockReset());

  it("names the files whose record is gone, as the document has them", async () => {
    findMany.mockResolvedValue([{ id: HERE }]);
    const gone = `/api/uploads/${GONE.toUpperCase()}`;
    expect(
      await missingFiles(
        db,
        withFiles(`/api/uploads/${HERE}`, gone, ` ${gone} `),
      ),
    ).toEqual([gone]);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0][0].where).toEqual({
      id: { in: [HERE, GONE] },
    });
  });

  it.each([
    ["no document", null],
    ["the logo", withFiles()],
    ["another site's file", withFiles(`https://x.test/api/uploads/${GONE}`)],
    ["an address without an id", withFiles("/api/uploads/old")],
    ["something that is no address", withFiles(4)],
  ])("asks nothing about %s", async (_what, document) => {
    expect(await missingFiles(db, document)).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("lets a failed look stop the save", async () => {
    findMany.mockRejectedValue(new Error("no connection"));
    await expect(
      missingFiles(db, withFiles(`/api/uploads/${GONE}`)),
    ).rejects.toThrow("no connection");
  });
});
