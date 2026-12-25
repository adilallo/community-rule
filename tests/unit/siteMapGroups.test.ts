import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSiteMapGroups } from "../../lib/siteMapGroups";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";
import { USE_CASE_DETAIL_SLUGS } from "../../lib/useCaseSyntheticPost";

const PAGE_FILE: Record<string, string> = {
  "/create": "(app)/create/page.tsx",
  "/login": "(app)/login/page.tsx",
};

function pageExists(href: string): boolean {
  const path = href.split("#")[0];
  if (path === "/") return true;
  const template = path.match(/^\/create\/review-template\/(.+)$/)?.[1];
  if (template) {
    return GOVERNANCE_TEMPLATE_CATALOG.some(({ slug }) => slug === template);
  }
  const story = path.match(/^\/use-cases\/(.+)$/)?.[1];
  if (story)
    return (USE_CASE_DETAIL_SLUGS as readonly string[]).includes(story);
  const article = path.match(/^\/blog\/(.+)$/)?.[1];
  if (article) return existsSync(join("content/blog", `${article}.md`));
  return existsSync(
    join("app", PAGE_FILE[path] ?? `(marketing)${path}/page.tsx`),
  );
}

describe("site map", () => {
  const ALL_ON = { privacy: true, terms: true, kit: true, press: true };
  const groups = buildSiteMapGroups(ALL_ON);
  const links = groups.flatMap((group) => group.links);

  it("has its six groups in order", () => {
    expect(groups.map(({ title }) => title)).toEqual([
      "Start a Rule",
      "Templates",
      "Write it together",
      "Learn",
      "Communities using CommunityRule",
      "About",
    ]);
  });

  it("lists every page once, with a name, and only pages that exist", () => {
    expect(new Set(links.map(({ href }) => href)).size).toBe(links.length);
    expect(links.filter(({ label }) => !label?.trim())).toEqual([]);
    expect(links.filter(({ href }) => !pageExists(href))).toEqual([]);
  });

  it("lists Press right after About", () => {
    const about = groups.find(({ id }) => id === "about");
    expect(about?.links.slice(0, 2)).toEqual([
      { href: "/about", label: "About" },
      { href: "/press", label: "Press" },
    ]);
  });

  it("leaves out every page that is kept out of search, except Press", () => {
    const held = links.filter(({ href }) => {
      const file = join("app", `(marketing)${href.split("#")[0]}/page.tsx`);
      return (
        existsSync(file) &&
        readFileSync(file, "utf8").includes("NO_INDEX_ROBOTS")
      );
    });
    expect(held.map(({ href }) => href)).toEqual(["/press"]);
  });

  it.each(["privacy", "terms", "kit", "press"] as const)(
    "lists /%s only while it is on",
    (page) => {
      const without = buildSiteMapGroups({ ...ALL_ON, [page]: false })
        .flatMap((group) => group.links)
        .map(({ href }) => href);
      expect(without).toEqual(
        links.map(({ href }) => href).filter((href) => href !== `/${page}`),
      );
      expect(without).toHaveLength(links.length - 1);
    },
  );
});
