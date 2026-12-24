import type { MetadataRoute } from "next";
import { ARTICLES_AWAITING_FINAL_COPY, getAllBlogPosts } from "./content";
import { isPrivacyPolicyEnabled } from "./privacyPolicyEnabled";
import { sitemapUrl } from "./siteMetadata";
import { USE_CASE_DETAIL_SLUGS } from "./useCaseSyntheticPost";

const STATIC_PUBLIC_PATHS = [
  "/",
  "/about",
  "/workshops",
  "/learn",
  "/templates",
  "/kit",
  "/press",
  "/privacy",
  "/cookies",
] as const;

/**
 * Public marketing URLs for `/sitemap.xml`, plus listed published rules when
 * the caller supplies them. Omits signed-in product routes (`/create`,
 * `/login`, `/profile`), admin, and unlisted guest-claim `/rules/[id]`.
 */
export function buildPublicSitemap(
  listedRules: ReadonlyArray<{ id: string; updatedAt: Date }> = [],
): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = STATIC_PUBLIC_PATHS.filter(
    (path) => path !== "/privacy" || isPrivacyPolicyEnabled(),
  ).map((path) => ({
    url: sitemapUrl(path),
  }));

  for (const post of getAllBlogPosts()) {
    if (ARTICLES_AWAITING_FINAL_COPY.has(post.slug)) continue;
    entries.push({
      url: sitemapUrl(`/blog/${post.slug}`),
      lastModified: post.lastModified,
    });
  }

  for (const slug of USE_CASE_DETAIL_SLUGS) {
    entries.push({ url: sitemapUrl(`/use-cases/${slug}`) });
    entries.push({ url: sitemapUrl(`/use-cases/${slug}/rule`) });
  }

  for (const rule of listedRules) {
    entries.push({
      url: sitemapUrl(`/rules/${encodeURIComponent(rule.id)}`),
      lastModified: rule.updatedAt,
    });
  }

  return entries;
}
