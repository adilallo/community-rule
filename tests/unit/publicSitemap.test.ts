import { describe, expect, it } from "vitest";
import {
  ARTICLES_AWAITING_FINAL_COPY,
  getAllBlogPosts,
} from "../../lib/content";
import { buildPublicSitemap } from "../../lib/publicSitemap";
import { PRODUCTION_SITE_ORIGIN, sitemapUrl } from "../../lib/siteMetadata";
import { USE_CASE_DETAIL_SLUGS } from "../../lib/useCaseSyntheticPost";

describe("buildPublicSitemap", () => {
  it("lists public marketing routes, blog posts, and use cases", () => {
    const urls = buildPublicSitemap().map((entry) => entry.url);

    expect(urls).toContain(PRODUCTION_SITE_ORIGIN);
    expect(urls).toContain(sitemapUrl("/about"));
    expect(urls).toContain(sitemapUrl("/workshops"));
    expect(urls).toContain(sitemapUrl("/learn"));
    expect(urls).toContain(sitemapUrl("/templates"));
    expect(urls).not.toContain(sitemapUrl("/blog"));
    expect(urls).not.toContain(sitemapUrl("/use-cases"));
    expect(urls).not.toContain(sitemapUrl("/how-it-works"));
    expect(urls).not.toContain(sitemapUrl("/terms"));
    expect(urls).toContain(sitemapUrl("/kit"));
    // The page is out of search until its words are approved.
    expect(urls).not.toContain(sitemapUrl("/press"));
    expect(urls).toContain(sitemapUrl("/privacy"));
    expect(urls).toContain(sitemapUrl("/cookies"));

    for (const post of getAllBlogPosts()) {
      expect(urls.includes(sitemapUrl(`/blog/${post.slug}`))).toBe(
        !ARTICLES_AWAITING_FINAL_COPY.has(post.slug),
      );
    }
    for (const slug of USE_CASE_DETAIL_SLUGS) {
      expect(urls).toContain(sitemapUrl(`/use-cases/${slug}`));
      expect(urls).toContain(sitemapUrl(`/use-cases/${slug}/rule`));
    }
  });

  it("omits signed-in, admin, and API routes", () => {
    const urls = buildPublicSitemap().map((entry) => entry.url);
    expect(urls.some((url) => url.includes("/login"))).toBe(false);
    expect(urls.some((url) => url.includes("/profile"))).toBe(false);
    expect(urls.some((url) => url.includes("/create"))).toBe(false);
    expect(urls.some((url) => url.includes("/monitor"))).toBe(false);
    expect(urls.some((url) => url.includes("/rule-counts"))).toBe(false);
    expect(urls.some((url) => url.includes("/api/"))).toBe(false);
  });

  it("appends listed published-rule URLs and omits them when none are supplied", () => {
    const withoutRules = buildPublicSitemap().map((entry) => entry.url);
    expect(withoutRules.some((url) => url.includes("/rules/"))).toBe(false);

    const updatedAt = new Date("2026-09-01T00:00:00.000Z");
    const withRules = buildPublicSitemap([{ id: "rule-1", updatedAt }]);
    const listed = withRules.find(
      (entry) => entry.url === sitemapUrl("/rules/rule-1"),
    );
    expect(listed).toEqual({
      url: sitemapUrl("/rules/rule-1"),
      lastModified: updatedAt,
    });
  });

  it("omits /privacy while the policy flag is off", () => {
    const previous = process.env.ENABLE_PRIVACY_POLICY;
    const previousPublic = process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    delete process.env.ENABLE_PRIVACY_POLICY;
    delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    try {
      const urls = buildPublicSitemap().map((entry) => entry.url);
      expect(urls).not.toContain(sitemapUrl("/privacy"));
      expect(urls).not.toContain(sitemapUrl("/terms"));
    } finally {
      if (previous === undefined) delete process.env.ENABLE_PRIVACY_POLICY;
      else process.env.ENABLE_PRIVACY_POLICY = previous;
      if (previousPublic === undefined) {
        delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
      } else {
        process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY = previousPublic;
      }
    }
  });
});
