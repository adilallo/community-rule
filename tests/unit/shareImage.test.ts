import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { defaultShareImages } from "../../lib/siteMetadata";

describe("default share image", () => {
  it("is the size its tags announce", async () => {
    const [image] = defaultShareImages();
    const file = await sharp(
      path.join(process.cwd(), "public", image.url),
    ).metadata();
    expect({ width: file.width, height: file.height }).toEqual({
      width: image.width,
      height: image.height,
    });
  });

  it("is the exported picture, which the article picture script leaves alone", () => {
    const script = readFileSync(
      path.join(process.cwd(), "scripts/generate-og-images.mjs"),
      "utf8",
    );
    expect(script).not.toMatch(/og-image(-templates)?\.png/);
  });
});
