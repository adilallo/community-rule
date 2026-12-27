import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/db", () => ({ prisma: {} }));

import { logger } from "../../lib/logger";
import { deleteDiskFilesForUploadIds } from "../../lib/server/uploads/deleteUploadedFiles";

describe("deleteDiskFilesForUploadIds", () => {
  let uploads = "";
  const warned = vi.spyOn(logger, "warn");

  beforeEach(async () => {
    uploads = await mkdtemp(path.join(tmpdir(), "delete-uploads-"));
    vi.stubEnv("UPLOAD_ROOT", uploads);
    warned.mockReset().mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(uploads, { recursive: true, force: true });
  });

  it("names a file as gone when it was deleted or was not there", async () => {
    const [picture, missing] = [randomUUID(), randomUUID()];
    await writeFile(path.join(uploads, `${picture}.webp`), "picture");
    expect(
      await deleteDiskFilesForUploadIds([picture, missing, picture]),
    ).toEqual([picture, missing]);
    expect(await readdir(uploads)).toEqual([]);
    expect(warned).not.toHaveBeenCalled();
  });

  it("does not name a file that is still there, and goes on", async () => {
    const [stuck, picture] = [randomUUID(), randomUUID()];
    await mkdir(path.join(uploads, `${stuck}.png`));
    await writeFile(path.join(uploads, `${picture}.pdf`), "file");
    expect(await deleteDiskFilesForUploadIds([stuck, picture])).toEqual([
      picture,
    ]);
    expect(await readdir(uploads)).toEqual([`${stuck}.png`]);
    expect(warned).toHaveBeenCalledTimes(1);
    expect(warned.mock.calls[0]).toContain(stuck);
  });

  it("never leaves the upload folder", async () => {
    const outside = path.join(uploads, "outside.png");
    const root = path.join(uploads, "root");
    await mkdir(root);
    await writeFile(outside, "picture");
    vi.stubEnv("UPLOAD_ROOT", root);
    expect(await deleteDiskFilesForUploadIds(["../outside"])).toEqual([]);
    expect(await readdir(uploads)).toContain("outside.png");
  });

  it.each([
    ["not set", () => ""],
    ["not there", () => path.join(uploads, "not-mounted")],
  ])("names nothing when the upload folder is %s", async (_name, root) => {
    vi.stubEnv("UPLOAD_ROOT", root());
    expect(await deleteDiskFilesForUploadIds([randomUUID()])).toEqual([]);
    expect(warned).toHaveBeenCalledTimes(1);
  });
});
