import type { MetadataRoute } from "next";
import { sitemapUrl } from "./siteMetadata";
import { GOVERNANCE_TEMPLATE_CATALOG } from "./templates/governanceTemplateCatalog";
import { ZINE_NUMBERS, zineHref, zinePdfHref } from "./zines";

/**
 * Pages for `/sitemap.xml`. Add a page in the change that ships its final
 * words; a page left out can still be opened.
 */
const PUBLIC_PATHS = [
  "/",
  "/about",
  "/workshops",
  "/learn",
  "/templates",
  "/how-it-works",
  ...ZINE_NUMBERS.filter((number) => zinePdfHref(number)).map(zineHref),
  ...GOVERNANCE_TEMPLATE_CATALOG.map(
    ({ slug }) => `/create/review-template/${slug}`,
  ),
];

export function buildPublicSitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: sitemapUrl(path) }));
}
