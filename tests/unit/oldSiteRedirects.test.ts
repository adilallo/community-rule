import { existsSync } from "node:fs";
import {
  getRewrittenUrl,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server";
import { NextRequest, type NextResponse } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "../../app/api/old-rule-link/route";
import nextConfig from "../../next.config.mjs";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";

const ORIGIN = "https://communityrule.info";

/** Where an address leads, or null when it stays where it is. */
async function leadsTo(address: string) {
  const url = `${ORIGIN}${address}`;
  let response: Response = await unstable_getResponseFromNextConfig({
    url,
    nextConfig,
  });
  const rewritten = getRewrittenUrl(response as NextResponse);
  if (rewritten) {
    expect(new URL(rewritten).pathname).toBe("/api/old-rule-link");
    response = await GET(new NextRequest(url), undefined);
  }
  const location = response.headers.get("location");
  if (!location) return null;
  expect(response.status).toBe(308);
  const { origin, pathname, search, hash } = new URL(location, ORIGIN);
  expect(origin).toBe(ORIGIN);
  return `${pathname}${search}${hash}`;
}

const template = (slug: string) => `/create/review-template/${slug}`;

const TEMPLATE_PAGES = {
  "benevolent-dictator": "benevolent-dictator",
  circles: "consensus-clusters",
  consensus: "consensus",
  "do-ocracy": "do-ocracy",
  "elected-board": "elected-board",
  jury: "sortition-jury",
  petition: "petition",
  "self-appointed-board": "self-appointed-board",
};

describe("links to the earlier site", () => {
  it.each(Object.entries(TEMPLATE_PAGES))(
    "opens the %s template",
    async (oldName, slug) => {
      expect(GOVERNANCE_TEMPLATE_CATALOG.map((entry) => entry.slug)).toContain(
        slug,
      );
      for (const address of [
        `/templates/${oldName}.html`,
        `/templates/${oldName}`,
        `/rules/${oldName}`,
      ]) {
        expect(await leadsTo(address), address).toBe(template(slug));
      }
    },
  );

  it.each([
    ["benevolent_dictator", "benevolent-dictator"],
    ["circles", "consensus-clusters"],
    ["consensus", "consensus"],
    ["do-ocracy", "do-ocracy"],
    ["elected_board", "elected-board"],
    ["jury", "sortition-jury"],
    ["petition", "petition"],
    ["self-appointed_board", "self-appointed-board"],
  ])("opens the template for ?r=%s", async (oldName, slug) => {
    expect(await leadsTo(`/create?r=${oldName}`)).toBe(template(slug));
  });

  it.each([
    ["/rules", "/templates"],
    ["/modules", "/templates"],
    ["/modules/lazy_consensus", "/templates"],
    ["/modules/Code_of_Conduct", "/templates"],
    ["/library", "/learn"],
    ["/guides", "/learn"],
    ["/guides/mutual-aid", "/learn"],
    ["/guides/git-repo", "/learn"],
    ["/guides/first-rule", "/how-it-works"],
    ["/guides/publish-rule", "/how-it-works"],
    ["/guides/modules", "/how-it-works"],
    ["/guides/governance-workshop", "/how-it-works"],
    ["/about/faq", "/learn#faq"],
    ["/contribute", "/about"],
    ["/rule-builder", "/create"],
  ])("sends %s to %s", async (address, page) => {
    expect(await leadsTo(address)).toBe(page);
  });

  it.each([
    "/book",
    "/assets/book/gov-booklet-MASTER.pdf",
    "/assets/book/gov-booklet-MASTER-print.pdf",
  ])("sends %s to the booklet", async (address) => {
    const file = await leadsTo(address);
    expect(file).toBe("/assets/marketing/governance-booklet.pdf");
    expect(existsSync(`public${file}`)).toBe(true);
  });

  it("opens the archive page of a saved Rule", async () => {
    expect(await leadsTo("/create?r=1600000000000")).toBe(
      "/archive/1600000000000",
    );
    expect(await leadsTo("/create?r=our-first-rule")).toBe(
      "/archive/our-first-rule",
    );
    expect(await leadsTo("/create?utm=mail&r=1600000000000")).toBe(
      "/archive/1600000000000",
    );
  });

  it.each([
    "//example.org",
    "https://example.org/",
    "../../profile",
    "..",
    "a b",
    "a\r\nSet-Cookie: b=c",
    "\u0000",
    "é",
    "1".repeat(256),
  ])("finds no Rule for %j", async (asked) => {
    expect(await leadsTo(`/create?r=${encodeURIComponent(asked)}`)).toBe(
      "/archive",
    );
  });

  it("finds nothing at the link's own route without a number", async () => {
    const response = await GET(
      new NextRequest(`${ORIGIN}/api/old-rule-link`),
      undefined,
    );
    expect(response.status).toBe(404);
  });

  it.each([
    "/create",
    "/create?r=",
    "/create?rule=1600000000000",
    "/create?step=review&ruleId=cmb1q2w3e0000abcd1234efgh",
    "/create/informational?r=1600000000000",
    "/create/review-template/petition",
    "/rules/cmb1q2w3e0000abcd1234efgh",
    "/templates",
    "/about",
    "/feed.xml",
    "/api/get_rule?ruleId=1600000000000",
    "/guides/unknown",
  ])("leaves %s alone", async (address) => {
    expect(await leadsTo(address)).toBeNull();
  });
});
