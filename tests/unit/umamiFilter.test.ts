import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getAllBlogPosts } from "../../lib/content";
import { umamiPublicPaths } from "../../lib/umami";
import { filterUmamiPayload } from "../../lib/umamiFilter";
import { ZINE_NUMBERS, isZineSlug, zineHref, zineSlug } from "../../lib/zines";

const SITE = "https://staging.example.org";
const PUBLIC = new Set(umamiPublicPaths());

function send(
  pathname: string,
  { referrer = "", type = "event", ...extra }: Record<string, unknown> = {},
) {
  return filterUmamiPayload(
    String(type),
    {
      website: "site-1",
      hostname: "staging.example.org",
      screen: "1280x800",
      language: "en-US",
      title: "Invented Fern Circle’s Rule — CommunityRule",
      url: SITE + pathname,
      referrer,
      ...extra,
    },
    PUBLIC,
  );
}

function pageRoutes(dir: string, route = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const segment = entry.name.startsWith("(") ? "" : `/${entry.name}`;
      return pageRoutes(path.join(dir, entry.name), route + segment);
    }
    return entry.name === "page.tsx" ? [route || "/"] : [];
  });
}

/** Every page in the app: an address it can have, and what Umami is told. */
const DECISIONS: Record<string, [address: string, reported: string]> = {
  "/": ["/", "/"],
  "/about": ["/about", "/about"],
  "/blog": ["/blog", "/blog"],
  "/blog/[slug]": [
    "/blog/digital-mediation-and-the-death-of-nuance",
    "/blog/digital-mediation-and-the-death-of-nuance",
  ],
  ...Object.fromEntries(
    ZINE_NUMBERS.filter((number) => isZineSlug(zineSlug(number))).map(
      (number) => [zineHref(number), [zineHref(number), zineHref(number)]],
    ),
  ),
  "/components-preview": ["/components-preview", "/other/"],
  "/cookies": ["/cookies", "/cookies"],
  "/create": ["/create", "/create/"],
  "/create/[screenId]": ["/create/community-name", "/create/"],
  "/create/review-template/[slug]": [
    "/create/review-template/consensus",
    "/create/review-template/consensus",
  ],
  "/create/templates": ["/create/templates", "/create/templates"],
  "/email-change/confirm": ["/email-change/confirm", "/email-change/"],
  "/how-it-works": ["/how-it-works", "/how-it-works"],
  "/invite/[ruleId]": ["/invite/cmf3rule0001", "/invite/"],
  "/invite/confirm": ["/invite/confirm", "/invite/"],
  "/invite/expired": ["/invite/expired", "/invite/"],
  "/kit": ["/kit", "/kit"],
  "/learn": ["/learn", "/learn"],
  "/login": ["/login", "/login/"],
  "/login/confirm": ["/login/confirm", "/login/"],
  "/monitor": ["/monitor", "/other/"],
  "/press": ["/press", "/press"],
  "/privacy": ["/privacy", "/privacy"],
  "/profile": ["/profile", "/profile/"],
  "/r/[shareSlug]": ["/r/k7f2-9qxm", "/r/"],
  "/rule-counts": ["/rule-counts", "/other/"],
  "/rules/[id]": ["/rules/cmf3rule0001", "/rules/"],
  "/site-map": ["/site-map", "/site-map"],
  "/templates": ["/templates", "/templates"],
  "/terms": ["/terms", "/terms"],
  "/use-cases": ["/use-cases", "/use-cases"],
  "/use-cases/[slug]": [
    "/use-cases/food-not-bombs",
    "/use-cases/food-not-bombs",
  ],
  "/use-cases/[slug]/rule": [
    "/use-cases/food-not-bombs/rule",
    "/use-cases/food-not-bombs/rule",
  ],
  "/weekly-counts": ["/weekly-counts", "/other/"],
  "/workshop-inquiries": ["/workshop-inquiries", "/other/"],
  "/workshops": ["/workshops", "/workshops"],
};

describe("filterUmamiPayload", () => {
  it("has a decision for every page in the app", () => {
    expect(pageRoutes(path.join(process.cwd(), "app")).sort()).toEqual(
      Object.keys(DECISIONS).sort(),
    );
  });

  describe.each(Object.entries(DECISIONS))(
    "%s",
    (_route, [address, reported]) => {
      it("reports the address and title", () => {
        const sent = send(`${address}?token=secret#secret`);
        expect(sent).toMatchObject({ url: SITE + reported, title: reported });
        expect(JSON.stringify(sent)).not.toMatch(/secret|Fern/);
      });

      it("reports it the same way as the previous page", () => {
        const full = send("/learn", {
          referrer: `${SITE}${address}?token=secret#secret`,
        });
        // Newer trackers leave the site's own origin off.
        const pathOnly = send("/learn", {
          referrer: `${address}?token=secret#secret`,
        });
        expect(full?.referrer).toBe(SITE + reported);
        expect(pathOnly).toEqual(full);
      });
    },
  );

  it("knows every article", () => {
    for (const { slug } of getAllBlogPosts()) {
      expect(send(`/blog/${slug}`)?.url).toBe(`${SITE}/blog/${slug}`);
    }
  });

  it.each([
    "/a-page-added-later",
    "/k7f2-9qxm",
    "/blog/cmf3rule0001",
    "/use-cases/cmf3rule0001",
    "/create/review-template/cmf3rule0001",
    "/R/k7f2-9qxm",
    "/about/cmf3rule0001",
  ])("hides an address it does not know: %s", (address) => {
    const sent = JSON.stringify(send(address, { referrer: SITE + address }));
    expect(sent).not.toMatch(/k7f2|cmf3|added-later/);
  });

  it("ignores a closing slash on a public page", () => {
    expect(send("/learn/")?.url).toBe(`${SITE}/learn`);
  });

  it("keeps only the site name of an outside previous page", () => {
    expect(
      send("/", { referrer: "https://mail.example.com/inbox/fern?m=1" })
        ?.referrer,
    ).toBe("https://mail.example.com/");
    expect(send("/", { referrer: "android-app://com.example" })?.referrer).toBe(
      "",
    );
    expect(send("/")?.referrer).toBe("");
  });

  it("drops fields it was not told about", () => {
    expect(
      Object.keys(send("/", { id: "person", tag: "t", data: { a: 1 } }) ?? {}),
    ).toEqual([
      "website",
      "hostname",
      "screen",
      "language",
      "url",
      "referrer",
      "title",
    ]);
  });

  it("sends nothing but page views", () => {
    expect(send("/", { type: "identify" })).toBeNull();
    expect(send("/", { type: "error" })).toBeNull();
    expect(send("/", { type: "performance" })).toBeNull();
    expect(send("/", { name: "clicked" })).toBeNull();
  });

  it("sends nothing when an address cannot be read", () => {
    expect(send("/", { url: "not an address" })).toBeNull();
    expect(send("/", { url: undefined })).toBeNull();
    expect(send("/", { referrer: "http://" })).toBeNull();
  });
});
