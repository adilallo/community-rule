import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPublicSitemap } from "../../lib/publicSitemap";
import { PRODUCTION_SITE_ORIGIN, sitemapUrl } from "../../lib/siteMetadata";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";
import { ZINE_NUMBERS, zineHref, zinePdfHref } from "../../lib/zines";

const urls = buildPublicSitemap().map((entry) => entry.url);

afterEach(() => vi.unstubAllEnvs());

describe("buildPublicSitemap", () => {
  it("lists only the pages whose words are final, and the thirteen templates", () => {
    expect(GOVERNANCE_TEMPLATE_CATALOG).toHaveLength(13);
    expect(urls).toEqual([
      PRODUCTION_SITE_ORIGIN,
      ...[
        "/about",
        "/workshops",
        "/learn",
        "/templates",
        "/how-it-works",
        "/blog/making-decisions-without-hierarchy",
        "/blog/operational-security-mutual-aid",
        "/blog/integrating-new-members-without-dilution",
        "/blog/knowledge-management-and-institutional-amnesia",
        "/blog/resolving-active-conflicts",
        "/blog/avoiding-burnout-sustainability-in-the-ruins",
        "/blog/how-chaos-concentrates-control",
        "/blog/the-price-of-leaving",
        "/blog/not-all-at-once",
      ].map(sitemapUrl),
      ...GOVERNANCE_TEMPLATE_CATALOG.map(({ slug }) =>
        sitemapUrl(`/create/review-template/${slug}`),
      ),
    ]);
  });

  it("leaves out pages held back until their words are approved", () => {
    const held = [
      "/press",
      "/privacy",
      ...ZINE_NUMBERS.filter((number) => !zinePdfHref(number)).map(zineHref),
    ];
    for (const path of held) expect(urls).not.toContain(sitemapUrl(path));
  });

  it.each(["", "true"])(
    "lists none of the switched pages with every switch at '%s'",
    (value) => {
      for (const name of ["PRIVACY_POLICY", "TERMS", "KIT", "PRESS"]) {
        vi.stubEnv(`ENABLE_${name}`, value);
      }
      const now = buildPublicSitemap().map((entry) => entry.url);
      for (const path of ["/privacy", "/terms", "/kit", "/press"]) {
        expect(now).not.toContain(sitemapUrl(path));
      }
    },
  );
});
