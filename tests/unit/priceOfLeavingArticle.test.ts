import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getAllBlogPosts,
  getBlogPostBySlug,
  getRelatedBlogPosts,
} from "../../lib/content";
import { CONTENT_CATALOG_SLUG_ORDER } from "../../lib/assetUtils";
import { buildPublicSitemap } from "../../lib/publicSitemap";
import { sitemapUrl } from "../../lib/siteMetadata";
import learn from "../../messages/en/pages/learn.json";

const SLUG = "the-price-of-leaving";

describe("The Price of Leaving", () => {
  it("is the ninth article, with the card words from the design", () => {
    const post = getBlogPostBySlug(SLUG);

    expect(post?.frontmatter).toMatchObject({
      title: "The Price of Leaving",
      description: "Capitalism holds people by making it cost too much to leave.",
      author: "prefigure.coop",
      date: "2027-02-18",
      background: { color: "#F5C1BF" },
    });
    expect(getAllBlogPosts()).toHaveLength(9);
    expect(CONTENT_CATALOG_SLUG_ORDER.at(-1)).toBe(SLUG);
  });

  it("comes last on Learn", () => {
    expect(learn.articleOrder).toHaveLength(9);
    expect(learn.articleOrder.at(-1)).toBe(SLUG);
    expect(learn.articleTitles[SLUG]).toBe("The Price of Leaving");
    expect(learn.articleSummaries[SLUG]).toBe(
      "Capitalism holds people by making it cost too much to leave.",
    );
  });

  it.each([
    "vertical.svg",
    "horizontal.svg",
    "section.svg",
    "tag.svg",
    "ornament-left.png",
    "ornament-right.png",
    "og.png",
  ])("has its own %s", (suffix) => {
    expect(
      existsSync(
        path.join(process.cwd(), "public/content/blog", `${SLUG}-${suffix}`),
      ),
    ).toBe(true);
  });

  it("can be a related article and names three of its own", () => {
    for (const other of getAllBlogPosts().filter((p) => p.slug !== SLUG)) {
      expect(
        getRelatedBlogPosts(other.slug, [SLUG]).map((p) => p.slug),
      ).toContain(SLUG);
    }
    const post = getBlogPostBySlug(SLUG);
    expect(
      getRelatedBlogPosts(SLUG, post?.frontmatter.related).map((p) => p.slug),
    ).toEqual(post?.frontmatter.related);
  });

  it("carries no print-only parts or drafting notes", () => {
    const body = getBlogPostBySlug(SLUG)?.content ?? "";

    expect(body).not.toMatch(/\[Art /);
    expect(body).not.toMatch(/invoice below|sheet above|story is below/i);
    expect(body).not.toMatch(/\b00\d [A-Z]/);
  });

  it("stays out of the sitemap until its words are final", () => {
    const urls = buildPublicSitemap().map((entry) => entry.url);
    expect(urls).not.toContain(sitemapUrl(`/blog/${SLUG}`));
  });
});
