#!/usr/bin/env node
/**
 * Raster 1200×630 Open Graph images: a zine's cover on the cover's own color,
 * or the section banner of an article that has one. The site's own share image
 * is drawn in Figma, not made here.
 *
 * Run: npm run generate:og-images
 */
import fs from "node:fs";
import { Buffer } from "node:buffer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS = path.join(ROOT, "content/blog");
const ART = path.join(ROOT, "public/content/blog");
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const COVER_MARGIN = 30;

/** Sharp draws no WebP picture inside an SVG and says nothing about it. */
async function readCover(cover) {
  let svg = fs.readFileSync(path.join(ART, cover), "utf8");
  const pictures = svg.match(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g) ?? [];
  for (const picture of pictures) {
    const webp = Buffer.from(picture.split(",")[1], "base64");
    const png = (await sharp(webp).png().toBuffer()).toString("base64");
    svg = svg.replace(picture, `data:image/png;base64,${png}`);
  }
  return Buffer.from(svg);
}

async function zineImage({ cover, color }) {
  const height = OG_HEIGHT - 2 * COVER_MARGIN;
  const poster = await sharp(await readCover(cover), {
    density: 144,
    unlimited: true,
  })
    .resize({ height })
    .toBuffer({ resolveWithObject: true });
  const { width } = poster.info;
  const edge = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2"/></svg>`;

  return sharp({
    create: {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      channels: 3,
      background: color,
    },
  }).composite([{ input: poster.data }, { input: Buffer.from(edge) }]);
}

function bannerImage(slug) {
  return sharp(path.join(ART, `${slug}-section.svg`), { density: 300 }).resize(
    OG_WIDTH,
    OG_HEIGHT,
    { fit: "cover", position: "centre" },
  );
}

async function main() {
  for (const file of fs.readdirSync(POSTS).sort()) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;
    const slug = path.basename(file, ".md");
    const { card } = matter.read(path.join(POSTS, file)).data;
    const outPath = path.join(ART, `${slug}-og.png`);
    const image = card ? await zineImage(card) : bannerImage(slug);
    await image.png({ palette: Boolean(card) }).toFile(outPath);
    console.log("Wrote", path.relative(ROOT, outPath));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
