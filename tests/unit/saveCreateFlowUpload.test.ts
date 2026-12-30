import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUploadRootFromEnvMock = vi.fn();
let uploadRoot: string | null = null;

vi.mock("../../lib/server/uploads/uploadRoot", async () => {
  const actual = await vi.importActual<
    typeof import("../../lib/server/uploads/uploadRoot")
  >("../../lib/server/uploads/uploadRoot");
  return {
    ...actual,
    getUploadRootFromEnv: () => getUploadRootFromEnvMock(),
  };
});

const db = vi.hoisted(() => ({
  lock: vi.fn(),
  aggregate: vi.fn(),
  create: vi.fn(),
}));
vi.mock("../../lib/server/db", () => {
  const upload = { create: db.create, aggregate: db.aggregate };
  const tx = { $executeRaw: db.lock, upload };
  return {
    prisma: {
      upload: { create: db.create },
      $transaction: (run: (_tx: typeof tx) => unknown) => run(tx),
    },
  };
});

import { ACCOUNT_UPLOAD_BYTES } from "../../lib/server/accountCaps";
import { saveCreateFlowUpload } from "../../lib/server/uploads/saveCreateFlowUpload";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe("saveCreateFlowUpload", () => {
  beforeEach(async () => {
    uploadRoot = await mkdtemp(path.join(tmpdir(), "cr-upload-save-"));
    getUploadRootFromEnvMock.mockReset();
    getUploadRootFromEnvMock.mockImplementation(() => uploadRoot);
    db.lock.mockReset().mockResolvedValue(1);
    db.create.mockReset().mockResolvedValue({});
    db.aggregate.mockReset().mockResolvedValue({ _sum: { byteLength: null } });
  });

  afterEach(() => {
    uploadRoot = null;
  });

  it("writes a sniffed PNG even when the client declared the wrong MIME", async () => {
    const saved = await saveCreateFlowUpload({
      purpose: "communityAvatar",
      buffer: PNG_1X1,
    });
    expect("error" in saved).toBe(false);
    if ("error" in saved) return;
    expect(saved.mimeType).toBe("image/png");
    const files = await readdir(uploadRoot!);
    expect(files).toEqual([`${saved.id}.png`]);
  });

  it("rejects spoofed bytes without writing", async () => {
    const saved = await saveCreateFlowUpload({
      purpose: "communityAvatar",
      buffer: Buffer.from("not an image"),
    });
    expect(saved).toEqual({ error: "validation", reason: "invalidType" });
    expect(await readdir(uploadRoot!)).toEqual([]);
  });

  describe("for an account", () => {
    const save = () =>
      saveCreateFlowUpload({
        purpose: "communityAvatar",
        buffer: PNG_1X1,
        userId: "u1",
      });
    const holds = (byteLength: number) =>
      db.aggregate.mockResolvedValue({ _sum: { byteLength } });

    it("takes a file that just fits, counting only what is on no finished Rule", async () => {
      const first = await save();
      if ("error" in first) throw new Error(first.error);
      holds(ACCOUNT_UPLOAD_BYTES - first.byteLength);
      expect(await save()).not.toHaveProperty("error");
      expect(db.aggregate).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { userId: "u1", ruleId: null } }),
      );
      expect(await readdir(uploadRoot!)).toHaveLength(2);
    });

    it.each([
      ["one byte too many", (size: number) => ACCOUNT_UPLOAD_BYTES - size + 1],
      ["an account that is over already", () => 3 * ACCOUNT_UPLOAD_BYTES],
    ])(
      "refuses %s, and keeps only the files from before",
      async (_what, held) => {
        const first = await save();
        if ("error" in first) throw new Error(first.error);
        holds(held(first.byteLength));
        expect(await save()).toEqual({ error: "noRoom" });
        expect(db.create).toHaveBeenCalledTimes(1);
        expect(await readdir(uploadRoot!)).toEqual([`${first.id}.png`]);
      },
    );

    it("still takes a small file after a large one was refused", async () => {
      const pdf = (megabytes: number) =>
        saveCreateFlowUpload({
          purpose: "customMethodAttachment",
          buffer: Buffer.alloc(megabytes * 1024 * 1024, "%PDF-1.4 "),
          userId: "u1",
        });
      holds(95 * 1024 * 1024);
      expect(await pdf(10)).toEqual({ error: "noRoom" });
      expect(await pdf(1)).toHaveProperty("id");
      expect(await readdir(uploadRoot!)).toHaveLength(1);
    });

    it("waits for its turn before it adds up", async () => {
      let takeTurn = () => {};
      db.lock.mockReturnValue(
        new Promise<void>((resolve) => (takeTurn = resolve)),
      );
      const saved = save();
      await vi.waitFor(() => expect(db.lock).toHaveBeenCalled());
      expect(db.aggregate).not.toHaveBeenCalled();
      takeTurn();
      expect(await saved).not.toHaveProperty("error");
    });
  });

  it("neither locks nor adds up for a guest", async () => {
    await saveCreateFlowUpload({ purpose: "communityAvatar", buffer: PNG_1X1 });
    expect(db.create).toHaveBeenCalledTimes(1);
    expect(db.lock).not.toHaveBeenCalled();
    expect(db.aggregate).not.toHaveBeenCalled();
  });

  it.each([
    ["an account", "u1"],
    ["a guest", null],
  ])("keeps no file of %s that could not be recorded", async (_who, userId) => {
    db.create.mockRejectedValue(new Error("database is down"));
    await expect(
      saveCreateFlowUpload({
        purpose: "communityAvatar",
        buffer: PNG_1X1,
        userId,
      }),
    ).rejects.toThrow("database is down");
    expect(await readdir(uploadRoot!)).toEqual([]);
  });
});
