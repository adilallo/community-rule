import { describe, expect, it } from "vitest";
import {
  getAllBlogPosts,
  getBlogPostBySlug,
  getRelatedBlogPosts,
} from "../../lib/content";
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
  });

  it("comes sixth on Learn", () => {
    expect(learn.articleOrder).toHaveLength(10);
    expect(learn.articleOrder.at(5)).toBe(SLUG);
    expect(learn.articleTitles[SLUG]).toBe("The Price of Leaving");
    expect(learn.articleSummaries[SLUG]).toBe(
      "A group can lower the price of leaving a job.",
    );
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

  it("stays out of the sitemap until its words are final", () => {
    const urls = buildPublicSitemap().map((entry) => entry.url);
    expect(urls).not.toContain(sitemapUrl(`/blog/${SLUG}`));
  });
});
