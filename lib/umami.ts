import { getBlogPostFiles } from "./content";
import { GOVERNANCE_TEMPLATE_CATALOG } from "./templates/governanceTemplateCatalog";
import { USE_CASE_DETAIL_SLUGS } from "./useCaseSyntheticPost";

/**
 * Optional Umami tracker. Unset env vars mean no script ships.
 * Cookie-free mode is an Umami server setting, not this snippet.
 *
 * Values are read by key at request time so Cloudron `env set` works
 * without rebuilding the image (`NEXT_PUBLIC_*` is otherwise inlined
 * at `next build`).
 */
function readEnv(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function umamiTracker(): { src: string; websiteId: string } | null {
  const src = readEnv("NEXT_PUBLIC_UMAMI_SRC");
  const websiteId = readEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID");
  if (!src || !websiteId) return null;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { src: url.href, websiteId };
  } catch {
    return null;
  }
}

/**
 * The only addresses Umami is given as they are. Every other page is reported
 * as its group, such as `/r/`, or as `/other/`. Add a page here only if its
 * address can never hold a person, a group, an id or a token.
 */
export function umamiPublicPaths(): string[] {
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
    "/templates",
    "/site-map",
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
