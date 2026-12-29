import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";
import { getBlogPostBySlug } from "../../lib/content";
import { articleShareImages } from "../../lib/siteMetadata";
import {
  ZINE_IDS,
  ZINE_NUMBERS,
  ZINES_TO_PRINT,
  isZineSlug,
  zineHref,
  zinePdfHref,
  zineSlug,
} from "../../lib/zines";
import learn from "../../messages/en/pages/learn.json";

const root = process.cwd();
const pagePath = (slug: string) =>
  path.join(root, "app/(marketing)/blog", slug, "page.tsx");

describe("the Anthology", () => {
  it("has ten zines, and one more stands beside it", () => {
    expect(ZINE_NUMBERS).toHaveLength(10);
    expect(ZINE_IDS).toHaveLength(11);
  });

  it.each(ZINE_IDS)("zine %s opens an article that exists", (zine) => {
    expect(zineHref(zine)).toBe(`/blog/${zineSlug(zine)}`);
    expect(
      fs.existsSync(path.join(root, "content/blog", `${zineSlug(zine)}.md`)),
    ).toBe(true);
  });

  it.each(ZINE_IDS)("zine %s has a page of its own with one h1", (zine) => {
    expect(isZineSlug(zineSlug(zine))).toBe(true);
    const page = fs.readFileSync(pagePath(zineSlug(zine)), "utf8");
    expect(page).toContain(`number="${zine}"`);
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).not.toMatch(/\[Art /);
  });

  it.each(ZINE_IDS)(
    "zine %s keeps its words on its page, not in its Markdown file",
    (zine) => {
      const { content } = getBlogPostBySlug(zineSlug(zine))!;
      expect(content.trim()).toBe("");
    },
  );

  it.each(ZINE_IDS)("zine %s has a cover card and a share picture", (zine) => {
    const slug = zineSlug(zine);
    const { card, thumbnail, related } = getBlogPostBySlug(slug)!.frontmatter;
    const art = path.join(root, "public/content/blog");
    expect(card!.cover).toBe(`zines/${zine}-card.svg`);
    expect(fs.existsSync(path.join(art, card!.cover))).toBe(true);
    expect(card!.minutes).toBeGreaterThan(0);
    expect(thumbnail).toBeFalsy();
    expect(fs.existsSync(path.join(art, `${slug}-og.png`))).toBe(true);
    expect(articleShareImages(slug, "")).toHaveLength(1);

    expect(related).toHaveLength(3);
    for (const other of related!) {
      expect(isZineSlug(other)).toBe(true);
      expect(other).not.toBe(slug);
    }
  });

  it.each(ZINE_IDS)(
    "zine %s has the cover's color behind its words",
    (zine) => {
      const { card } = getBlogPostBySlug(zineSlug(zine))!.frontmatter;
      const cover = fs.readFileSync(
        path.join(root, "public/content/blog", card!.cover),
        "utf8",
      );
      const background = cover.match(/\bfill="#([0-9a-f]{3,6})"/i)![1];
      const color = background.length === 3 ? background.repeat(2) : background;
      expect(`#${color.toUpperCase()}`).toBe(card!.color);
    },
  );

  it("lists every zine on Learn", () => {
    const slugs = ZINE_IDS.map(zineSlug).sort();
    expect([...learn.articleOrder].sort()).toEqual(slugs);
    expect(Object.keys(learn.articleTitles).sort()).toEqual(slugs);
    expect(Object.keys(learn.articleSummaries).sort()).toEqual(slugs);
  });

  it("keeps the PDF of every zine with a print link, and no other", () => {
    const kept = fs
      .globSync("public/zines/*", { cwd: root })
      .map((file) => file.replace(/^public/, ""));
    expect(kept.sort()).toEqual(ZINES_TO_PRINT.map(zinePdfHref).sort());
  });
});

describe("a replaced PDF", () => {
  // A PDF keeps its name when it is replaced, so a browser that kept the old
  // one for a year would never show the new one.
  it("is under no rule that lets browsers keep it", async () => {
    const longLived = (await nextConfig.headers())
      .filter(({ headers }) =>
        headers.some(
          ({ key, value }) =>
            key === "Cache-Control" && value.includes("max-age"),
        ),
      )
      .map(({ source }) => source);

    expect(longLived.length).toBeGreaterThan(0);
    for (const source of longLived) {
      expect(source).toMatch(/^\/(static|assets)\//);
    }
    for (const zine of ZINE_IDS) {
      expect(zinePdfHref(zine)).toMatch(/^\/zines\//);
    }
  });
});
