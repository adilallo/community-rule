import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";
import {
  ZINE_NUMBERS,
  isZineSlug,
  zineHref,
  zinePdfHref,
  zineSlug,
} from "../../lib/zines";

const root = process.cwd();
const pagePath = (slug: string) =>
  path.join(root, "app/(marketing)/blog", slug, "page.tsx");

const on = ZINE_NUMBERS.filter((number) => zinePdfHref(number));
const held = ZINE_NUMBERS.filter((number) => !zinePdfHref(number));

describe("the Anthology's on and off list", () => {
  it("holds back three of the ten zines", () => {
    expect(ZINE_NUMBERS).toHaveLength(10);
    expect(held).toEqual(["004", "006", "008"]);
  });

  it.each(ZINE_NUMBERS)("zine %s opens an article that exists", (number) => {
    expect(zineHref(number)).toBe(`/blog/${zineSlug(number)}`);
    expect(
      fs.existsSync(path.join(root, "content/blog", `${zineSlug(number)}.md`)),
    ).toBe(true);
  });

  it.each(on)("zine %s has its page and its PDF", (number) => {
    expect(isZineSlug(zineSlug(number))).toBe(true);
    expect(fs.existsSync(pagePath(zineSlug(number)))).toBe(true);
    expect(fs.existsSync(path.join(root, "public", zinePdfHref(number)!))).toBe(
      true,
    );
  });

  it.each(held)("held zine %s has no page of its own", (number) => {
    expect(isZineSlug(zineSlug(number))).toBe(false);
    expect(fs.existsSync(pagePath(zineSlug(number)))).toBe(false);
  });

  it("keeps no PDF of a held zine", () => {
    const listed = on.map((number) => path.basename(zinePdfHref(number)!));
    expect(fs.readdirSync(path.join(root, "public/zines")).sort()).toEqual(
      listed.sort(),
    );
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
