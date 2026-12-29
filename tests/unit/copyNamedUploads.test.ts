import { mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUploadRootFromEnvMock = vi.fn();
const findManyMock = vi.fn();
const createMock = vi.fn();
const deleteManyMock = vi.fn();
const updateRuleMock = vi.fn();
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

vi.mock("../../lib/server/db", () => ({
  prisma: {
    upload: {
      findMany: (...args: unknown[]) => findManyMock(...args),
      create: (...args: unknown[]) => createMock(...args),
      deleteMany: (...args: unknown[]) => deleteManyMock(...args),
    },
    publishedRule: {
      update: (...args: unknown[]) => updateRuleMock(...args),
    },
  },
}));

import { copyNamedUploadsForRule } from "../../lib/server/uploads/copyNamedUploads";

const SOURCE_ID = "550e8400-e29b-41d4-a716-446655440000";
const OTHER_ID = "550e8400-e29b-41d4-a716-446655440001";
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe("copyNamedUploadsForRule", () => {
  beforeEach(async () => {
    uploadRoot = await mkdtemp(path.join(tmpdir(), "cr-upload-copy-"));
    getUploadRootFromEnvMock.mockReset();
    getUploadRootFromEnvMock.mockImplementation(() => uploadRoot);
    findManyMock.mockReset();
    createMock.mockReset();
    deleteManyMock.mockReset();
    updateRuleMock.mockReset();
    deleteManyMock.mockResolvedValue({ count: 0 });
    createMock.mockImplementation(async ({ data }: { data: { id: string } }) => data);
    updateRuleMock.mockResolvedValue({});
  });

  afterEach(() => {
    uploadRoot = null;
  });

  it("copies files owned by the source Rule and rewrites the dest document", async () => {
    await writeFile(path.join(uploadRoot!, `${SOURCE_ID}.png`), PNG_1X1);
    findManyMock.mockResolvedValueOnce([
      {
        id: SOURCE_ID,
        mimeType: "image/png",
        byteLength: PNG_1X1.length,
        purpose: "communityAvatar",
      },
    ]);

    const document = {
      communityAvatarUrl: `/api/uploads/${SOURCE_ID}`,
      leftover: `/api/uploads/${OTHER_ID}`,
    };
    const result = (await copyNamedUploadsForRule({
      document,
      sourceRuleId: "rule-src",
      destRuleId: "rule-dest",
      userId: "user-1",
    })) as {
      communityAvatarUrl: string;
      leftover: string;
    };

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: { in: [SOURCE_ID, OTHER_ID] },
          OR: [{ ruleId: "rule-src" }, { ruleId: null }],
        },
      }),
    );
    expect(createMock).toHaveBeenCalledTimes(1);
    const createdId = createMock.mock.calls[0]![0].data.id as string;
    expect(createdId).not.toBe(SOURCE_ID);
    expect(createMock.mock.calls[0]![0].data).toEqual(
      expect.objectContaining({
        mimeType: "image/png",
        purpose: "communityAvatar",
        userId: "user-1",
        ruleId: "rule-dest",
      }),
    );
    expect(result.communityAvatarUrl).toBe(`/api/uploads/${createdId}`);
    expect(result.leftover).toBe(`/api/uploads/${OTHER_ID}`);
    expect(updateRuleMock).toHaveBeenCalledWith({
      where: { id: "rule-dest" },
      data: { document: result },
    });
    const files = await readdir(uploadRoot!);
    expect(files).toContain(`${SOURCE_ID}.png`);
    expect(files).toContain(`${createdId}.png`);
    expect(await readFile(path.join(uploadRoot!, `${createdId}.png`))).toEqual(
      PNG_1X1,
    );
  });

  it("leaves out a file the new Rule takes over itself", async () => {
    findManyMock.mockResolvedValueOnce([]);
    await copyNamedUploadsForRule({
      document: {
        communityAvatarUrl: `/api/uploads/${SOURCE_ID}`,
        attachment: `/api/uploads/${OTHER_ID}`,
      },
      sourceRuleId: "rule-src",
      destRuleId: "rule-dest",
      userId: "user-1",
      except: [SOURCE_ID],
    });
    expect(findManyMock.mock.calls[0]![0].where.id).toEqual({ in: [OTHER_ID] });
  });

  it("leaves the document unchanged when the source Rule owns none of the named files", async () => {
    const document = { logo: `/api/uploads/${SOURCE_ID}` };
    findManyMock.mockResolvedValueOnce([]);
    const result = await copyNamedUploadsForRule({
      document,
      sourceRuleId: "rule-src",
      destRuleId: "rule-dest",
      userId: "user-1",
    });
    expect(result).toBe(document);
    expect(createMock).not.toHaveBeenCalled();
    expect(updateRuleMock).not.toHaveBeenCalled();
  });

  it("drops the copies and throws when the rewritten document cannot be saved", async () => {
    await writeFile(path.join(uploadRoot!, `${SOURCE_ID}.png`), PNG_1X1);
    findManyMock.mockResolvedValueOnce([
      {
        id: SOURCE_ID,
        mimeType: "image/png",
        byteLength: PNG_1X1.length,
        purpose: "communityAvatar",
      },
    ]);
    updateRuleMock.mockRejectedValueOnce(new Error("persist failed"));

    await expect(
      copyNamedUploadsForRule({
        document: { communityAvatarUrl: `/api/uploads/${SOURCE_ID}` },
        sourceRuleId: "rule-src",
        destRuleId: "rule-dest",
        userId: "user-1",
      }),
    ).rejects.toThrow("persist failed");

    const createdId = createMock.mock.calls[0]![0].data.id as string;
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: { in: [createdId] } },
    });
    const files = await readdir(uploadRoot!);
    expect(files).toContain(`${SOURCE_ID}.png`);
    expect(files).not.toContain(`${createdId}.png`);
  });
});
