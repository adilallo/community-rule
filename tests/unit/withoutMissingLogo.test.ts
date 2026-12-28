import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { withoutMissingLogo } from "../../lib/server/uploads/withoutMissingLogo";

const ID = "11111111-1111-4111-8111-111111111111";
const findUnique = vi.fn();
const db = { upload: { findUnique } } as unknown as Prisma.TransactionClient;

const withLogo = (communityAvatarUrl: unknown) => ({
  sections: [],
  previewSurfaceColor: "teal",
  communityAvatarUrl,
});

describe("withoutMissingLogo", () => {
  beforeEach(() => void findUnique.mockReset());

  it("leaves out a logo whose record is gone, and nothing else", async () => {
    findUnique.mockResolvedValue(null);
    const sent = withLogo(`/api/uploads/${ID}`);
    expect(await withoutMissingLogo(db, sent)).toStrictEqual({
      document: { sections: [], previewSurfaceColor: "teal" },
      logoRemoved: true,
    });
    expect(sent.communityAvatarUrl).toBe(`/api/uploads/${ID}`);
  });

  it("keeps a logo that is there", async () => {
    findUnique.mockResolvedValue({ id: ID });
    const sent = withLogo(`/api/uploads/${ID}`);
    const { document, logoRemoved } = await withoutMissingLogo(db, sent);
    expect(document).toBe(sent);
    expect(logoRemoved).toBe(false);
  });

  it.each([
    ["no document", null],
    ["no logo", { sections: [] }],
    ["a picture of the site", withLogo("/assets/marketing/avatar-1.png")],
    ["another site's picture", withLogo(`https://x.test/api/uploads/${ID}`)],
    ["an address without an id", withLogo("/api/uploads/old")],
    ["something that is no address", withLogo(4)],
  ])("asks nothing about %s", async (_what, sent) => {
    expect(await withoutMissingLogo(db, sent)).toEqual({
      document: sent,
      logoRemoved: false,
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("lets a failed look stop the save", async () => {
    findUnique.mockRejectedValue(new Error("no connection"));
    await expect(
      withoutMissingLogo(db, withLogo(`/api/uploads/${ID}`)),
    ).rejects.toThrow("no connection");
  });
});
