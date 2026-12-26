import { getBlogPostFiles } from "./content";
import { GOVERNANCE_TEMPLATE_CATALOG } from "./templates/governanceTemplateCatalog";
import { USE_CASE_DETAIL_SLUGS } from "./useCaseSyntheticPost";

/**
 * The pages whose visits are counted by address. Every other page is counted
 * as its kind, such as `/create/`, or as `/other/`. Add a page here only if its
 * address can never hold a person, a group, an id or a token.
 */
export function publicPagePaths(): string[] {
  return [
    "/",
    "/about",
    "/blog",
    "/cookies",
    "/create/templates",
    "/how-it-works",
    "/kit",
    "/learn",
    "/press",
    "/privacy",
    "/site-map",
    "/templates",
    "/terms",
    "/use-cases",
    "/workshops",
    ...getBlogPostFiles().map((file) => `/blog/${file.replace(/\.mdx?$/, "")}`),
    ...USE_CASE_DETAIL_SLUGS.flatMap((slug) => [
      `/use-cases/${slug}`,
      `/use-cases/${slug}/rule`,
    ]),
    ...GOVERNANCE_TEMPLATE_CATALOG.map(
      ({ slug }) => `/create/review-template/${slug}`,
    ),
  ];
}
