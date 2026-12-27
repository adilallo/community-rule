import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  contentBlogHorizontalPath,
  contentBlogVerticalPath,
} from "../../lib/assetUtils";
import { getAllBlogPosts } from "../../lib/content";
import { isZineSlug } from "../../lib/zines";
import { extractSectionBannerFill } from "../../lib/blogSectionBackground";

const ART_DIR = path.join(process.cwd(), "public/content/blog");

function readArt(fileName: string): string {
  return fs.readFileSync(path.join(ART_DIR, fileName), "utf8");
}

function firstFill(svg: string): string {
  return (
    svg.match(/<(?:rect|path)\b[^>]*\bfill="(#[0-9A-Fa-f]{6})"/)?.[1] ?? ""
  );
}

/** Exports of one color differ by a few steps between the banner and the card. */
function colorDistance(a: string, b: string): number {
  const channels = (hex: string) =>
    [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const other = channels(b);
  return Math.max(...channels(a).map((value, i) => Math.abs(value - other[i])));
}

describe("article card art", () => {
  const slugs = getAllBlogPosts()
    .map(({ slug }) => slug)
    .filter((slug) => !isZineSlug(slug));

  it.each(["sample-article", ...slugs])(
    "%s has the same background on its cards as on its own banner",
    (slug) => {
      const banner = extractSectionBannerFill(readArt(`${slug}-section.svg`));
      expect(banner).not.toBeNull();
      for (const file of [
        contentBlogVerticalPath(slug),
        contentBlogHorizontalPath(slug),
      ]) {
        const card = firstFill(readArt(path.basename(file)));
        expect(card).not.toBe("");
        expect(colorDistance(card, banner!)).toBeLessThanOrEqual(5);
      }
    },
  );
});
