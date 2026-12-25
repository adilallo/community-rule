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
  it("is the ninth of ten articles, with the card words from the design", () => {
    const post = getBlogPostBySlug(SLUG);

    expect(post?.frontmatter).toMatchObject({
      title: "The Price of Leaving",
      description: "A group can lower the price of leaving a job.",
      author: "prefigure.coop",
      date: "2027-02-18",
      background: { color: "#FBF5E6" },
    });
    expect(getAllBlogPosts()).toHaveLength(10);
    expect(CONTENT_CATALOG_SLUG_ORDER.at(8)).toBe(SLUG);
  });

  it("comes ninth on Learn", () => {
    expect(learn.articleOrder).toHaveLength(10);
    expect(learn.articleOrder.at(8)).toBe(SLUG);
    expect(learn.articleTitles[SLUG]).toBe("The Price of Leaving");
    expect(learn.articleSummaries[SLUG]).toBe(
      "A group can lower the price of leaving a job.",
    );
  });

  it.each(["vertical.svg", "horizontal.svg", "tag.svg", "og.png"])(
    "has its own %s",
    (suffix) => {
      expect(
        existsSync(
          path.join(process.cwd(), "public/content/blog", `${SLUG}-${suffix}`),
        ),
      ).toBe(true);
    },
  );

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

  it("stays out of the sitemap until its words are final", () => {
    const urls = buildPublicSitemap().map((entry) => entry.url);
    expect(urls).not.toContain(sitemapUrl(`/blog/${SLUG}`));
  });
});
