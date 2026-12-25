import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";
import { getBlogPostBySlug } from "../../lib/content";
import { articleShareImages } from "../../lib/siteMetadata";
import {
  ZINE_NUMBERS,
  isZineSlug,
  zineHref,
  zinePdfHref,
  zineSlug,
} from "../../lib/zines";
import learn from "../../messages/en/pages/learn.json";

const root = process.cwd();
const pagePath = (slug: string) =>
  path.join(root, "app/(marketing)/blog", slug, "page.tsx");

const on = ZINE_NUMBERS.filter((number) => zinePdfHref(number));
const held = ZINE_NUMBERS.filter((number) => !zinePdfHref(number));

describe("the Anthology's on and off list", () => {
  it("holds back one of the ten zines", () => {
    expect(ZINE_NUMBERS).toHaveLength(10);
    expect(held).toEqual(["008"]);
  });

  it.each(ZINE_NUMBERS)("zine %s opens an article that exists", (number) => {
    expect(zineHref(number)).toBe(`/blog/${zineSlug(number)}`);
    expect(
      fs.existsSync(path.join(root, "content/blog", `${zineSlug(number)}.md`)),
    ).toBe(true);
  });

  it.each(on)("zine %s has a page of its own with one h1", (number) => {
    expect(isZineSlug(zineSlug(number))).toBe(true);
    const page = fs.readFileSync(pagePath(zineSlug(number)), "utf8");
    expect(page).toContain(`number="${number}"`);
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).not.toMatch(/\[Art /);
  });

  it.each(on)("zine %s keeps no text of the older article", (number) => {
    const { content } = getBlogPostBySlug(zineSlug(number))!;
    expect(content.trim()).toBe("");
  });

  it.each(on)("zine %s has a cover card and a share picture", (number) => {
    const slug = zineSlug(number);
    const { card, thumbnail, related } = getBlogPostBySlug(slug)!.frontmatter;
    const art = path.join(root, "public/content/blog");
    expect(card!.cover).toBe(`zines/${number}-card.svg`);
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

  it.each(on)("zine %s has the cover's color behind its words", (number) => {
    const { card } = getBlogPostBySlug(zineSlug(number))!.frontmatter;
    const cover = fs.readFileSync(
      path.join(root, "public/content/blog", card!.cover),
      "utf8",
    );
    const background = cover.match(/\bfill="#([0-9a-f]{3,6})"/i)![1];
    const color = background.length === 3 ? background.repeat(2) : background;
    expect(`#${color.toUpperCase()}`).toBe(card!.color);
  });

  it.each(held)("held zine %s keeps the older article's card", (number) => {
    const { card, thumbnail } = getBlogPostBySlug(
      zineSlug(number),
    )!.frontmatter;
    expect(card).toBeUndefined();
    expect(thumbnail?.vertical).toBeTruthy();
  });

  it("lists every zine that is on, and no held one, on Learn", () => {
    const slugs = on.map(zineSlug).sort();
    expect([...learn.articleOrder].sort()).toEqual(slugs);
    expect(Object.keys(learn.articleTitles).sort()).toEqual(slugs);
    expect(Object.keys(learn.articleSummaries).sort()).toEqual(slugs);
  });

  it.each(held)("held zine %s has no page of its own", (number) => {
    expect(isZineSlug(zineSlug(number))).toBe(false);
    expect(fs.existsSync(pagePath(zineSlug(number)))).toBe(false);
  });

  it("keeps the PDF of every zine that is on, and of no other", () => {
    const kept = fs
      .globSync("public/zines/*", { cwd: root })
      .map((file) => file.replace(/^public/, ""));
    expect(kept.sort()).toEqual(on.map((number) => zinePdfHref(number)));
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
    for (const number of on) {
      expect(zinePdfHref(number)).toMatch(/^\/zines\//);
    }
  });
});
