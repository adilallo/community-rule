import type { MetadataRoute } from "next";
import { buildPublicSitemap } from "../lib/publicSitemap";
import { listListedPublishedRulesForSitemap } from "../lib/server/publishedRules";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listedRules = await listListedPublishedRulesForSitemap();
  return buildPublicSitemap(listedRules);
}
