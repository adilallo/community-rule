import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { convertLogo } from "../../lib/server/convertLogo";

let root = "";
beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "convert-logo-"));
});
afterAll(async () => {
  await rm(root, { recursive: true });
});

/** One color, so the file is quickly made. */
async function picture(
  width: number,
  height: number,
  save: (_plain: Sharp) => Sharp,
): Promise<string> {
  const plain = sharp({
    create: { width, height, channels: 3, background: "#c84" },
  });
  const file = path.join(root, crypto.randomUUID());
  await save(plain).toFile(file);
  return file;
}

const small = (logo: Sharp) => logo.resize(20, 20).png().toBuffer();

describe("convertLogo", () => {
  it.each([
    ["a phone photo", 4032, 3024, (plain: Sharp) => plain.jpeg()],
    [
      "a phone photo saved for the web",
      4032,
      3024,
      (plain: Sharp) => plain.jpeg({ progressive: true }),
    ],
    [
      "a screenshot",
      3840,
      2160,
      (plain: Sharp) => plain.png({ compressionLevel: 1 }),
    ],
  ])("makes %s small", async (_what, width, height, save) => {
    const made = await convertLogo(await picture(width, height, save), small);
    const { width: madeWidth } = await sharp(made as Buffer).metadata();
    expect(madeWidth).toBe(20);
  });

  it("leaves out a picture over the limit, and makes the next one", async () => {
    const over = await picture(10_000, 5_100, (plain) => plain.jpeg());
    const logo = await picture(60, 20, (plain) => plain.webp());
    expect(await convertLogo(over, small)).toBeNull();
    expect(await convertLogo(logo, small)).toBeInstanceOf(Buffer);
  });

  it("makes one logo at a time, and goes on after one that fails", async () => {
    const logo = await picture(60, 20, (plain) => plain.png());
    const broken = path.join(root, "broken");
    await writeFile(broken, "not a picture");
    let working = 0;
    let most = 0;
    const counted = async (opened: Sharp) => {
      working += 1;
      most = Math.max(most, working);
      const made = await small(opened);
      working -= 1;
      return made;
    };
    const made = await Promise.allSettled(
      [logo, broken, logo, logo].map((file) => convertLogo(file, counted)),
    );
    expect(made.map(({ status }) => status)).toEqual([
      "fulfilled",
      "rejected",
      "fulfilled",
      "fulfilled",
    ]);
    expect(most).toBe(1);
  });
});
