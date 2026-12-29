import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const findFirstMock = vi.fn();
vi.mock("../../lib/server/db", () => ({
  prisma: { upload: { findFirst: (args: unknown) => findFirstMock(args) } },
}));

import { readPdfLogo } from "../../lib/server/pdfLogo";

const ID = "3f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const LARGE_ID = "5f2b8c1e-5d4a-4b6c-8e7f-0a1b2c3d4e5f";
const URL = `/api/uploads/${ID}`;
let root = "";

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "pdf-logo-"));
  vi.stubEnv("UPLOAD_ROOT", root);
  await sharp({
    create: {
      width: 60,
      height: 20,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .webp()
    .toFile(path.join(root, `${ID}.webp`));
  await sharp({
    create: {
      width: 10_000,
      height: 5_100,
      channels: 3,
      background: "#123456",
    },
  })
    .jpeg()
    .toFile(path.join(root, `${LARGE_ID}.jpg`));
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true });
});
beforeEach(() => {
  findFirstMock.mockReset();
});

describe("readPdfLogo", () => {
  it("turns the Rule's own logo into a square JPEG on white", async () => {
    findFirstMock.mockResolvedValue({ id: ID });
    const jpeg = await readPdfLogo("rule-1", URL);
    const { info, data } = await sharp(jpeg as Uint8Array)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([288, 288]);
    expect(data[0]).toBeGreaterThan(250);
  });

  it("leaves out a logo with dimensions over the limit", async () => {
    findFirstMock.mockResolvedValue({ id: LARGE_ID });
    expect(await readPdfLogo("rule-1", `/api/uploads/${LARGE_ID}`)).toBeNull();
  });

  it("leaves another Rule's private upload unread", async () => {
    findFirstMock.mockImplementation(async ({ where }) =>
      where.ruleId === "someone-elses" ? { id: ID } : null,
    );
    expect(await readPdfLogo("rule-1", URL)).toBeNull();
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: ID, ruleId: "rule-1" } }),
    );
  });

  it("asks the database nothing about an address that is no upload", async () => {
    expect(await readPdfLogo("rule-1", "https://x.test/a.png")).toBeNull();
    expect(findFirstMock).not.toHaveBeenCalled();
  });
});
