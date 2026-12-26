import { readdirSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { executeRawMock } = vi.hoisted(() => ({ executeRawMock: vi.fn() }));

vi.mock("../../lib/server/db", () => ({
  prisma: { $executeRaw: executeRawMock },
}));

import { POST } from "../../app/api/visits/route";
import { getAllBlogPosts } from "../../lib/content";
import { logger } from "../../lib/logger";
import { ZINE_NUMBERS, isZineSlug, zineHref, zineSlug } from "../../lib/zines";

const HOUR_MS = 60 * 60 * 1000;
const SITE = "https://staging.example.org";

function visit(
  body: unknown,
  { network = "203.0.113.1", ...headers }: Record<string, string> = {},
) {
  return POST(
    new NextRequest("http://0.0.0.0:3000/api/visits", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `${network}, 10.0.0.1`,
        ...headers,
      },
      body: JSON.stringify(body),
    }),
    undefined,
  );
}

type Statement = { sql: string; values: unknown[] };

/** What was added since the last look. */
function counted() {
  const statements = executeRawMock.mock.calls.map(
    ([statement]) => statement as Statement,
  );
  executeRawMock.mockClear();
  const page = statements.find(({ sql }) => sql.includes("PageVisitCount"));
  const site = statements.find(({ sql }) => sql.includes("OutsideSiteCount"));
  return {
    page: page?.values[1] ?? null,
    // The statement also has the name for "other", so look at what is not that.
    site: site
      ? (site.values.find(
          (value) =>
            typeof value === "string" &&
            value !== "other" &&
            !/^\d{4}-\d{2}-\d{2}$/.test(value),
        ) ?? "other")
      : null,
    written: JSON.stringify(statements),
  };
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

/** Every page in the app: an address it can have, and the name it counts under. */
const DECISIONS: Record<string, [address: string, counted: string | null]> = {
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
  "/invite/[ruleId]": ["/invite/cmf3rule0001", null],
  "/invite/confirm": ["/invite/confirm", null],
  "/invite/expired": ["/invite/expired", null],
  "/kit": ["/kit", "/kit"],
  "/learn": ["/learn", "/learn"],
  "/login": ["/login", "/login/"],
  "/login/confirm": ["/login/confirm", "/login/"],
  "/monitor": ["/monitor", "/other/"],
  "/press": ["/press", "/press"],
  "/privacy": ["/privacy", "/privacy"],
  "/profile": ["/profile", "/profile/"],
  "/r/[shareSlug]": ["/r/k7f2-9qxm", null],
  "/rule-counts": ["/rule-counts", "/other/"],
  "/rules/[id]": ["/rules/cmf3rule0001", null],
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

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["Date", "setTimeout", "clearTimeout"],
    now: new Date("2027-02-03T12:00:00Z"),
  });
  vi.stubEnv("CLOUDRON_APP_ORIGIN", SITE);
  vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
  executeRawMock.mockReset().mockResolvedValue(1);
});

afterEach(() => {
  // The hour's limits end with it.
  vi.advanceTimersByTime(HOUR_MS);
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("which name a page counts under", () => {
  it("has a decision for every page in the app", () => {
    expect(pageRoutes(path.join(process.cwd(), "app")).sort()).toEqual(
      Object.keys(DECISIONS).sort(),
    );
  });

  it.each(Object.entries(DECISIONS))("%s", async (_route, [address, name]) => {
    const res = await visit({ path: address, from: "news.example.com" });
    expect(res.status).toBe(204);
    expect(counted()).toMatchObject({
      page: name,
      site: name === null ? null : "news.example.com",
    });
  });

  it("knows every article", async () => {
    for (const { slug } of getAllBlogPosts()) {
      await visit({ path: `/blog/${slug}` });
      expect(counted().page).toBe(`/blog/${slug}`);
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
    "/learn?token=k7f2",
    "/k7f2/k7f2".repeat(2_000),
  ])("never stores an address it does not know: %.40s", async (address) => {
    expect((await visit({ path: address })).status).toBe(204);
    const { page, written } = counted();
    expect(["/other/", "/create/"]).toContain(page);
    expect(written).not.toMatch(/k7f2|cmf3|added-later/);
  });

  it("ignores a closing slash on a public page", async () => {
    await visit({ path: "/learn/" });
    expect(counted().page).toBe("/learn");
  });
});

describe("which name an outside site counts under", () => {
  it.each([
    ["news.example.com", "news.example.com"],
    ["WWW.Example.COM", "example.com"],
    ["xn--bcher-kva.example", "xn--bcher-kva.example"],
    ["staging.example.org", null],
    ["communityrule.info", null],
    ["www.communityrule.com", null],
    ["analytics.communityrule.info", null],
    ["notcommunityrule.info", "notcommunityrule.info"],
    ["localhost", null],
    ["192.0.2.7", null],
    ["[2001:db8::1]", null],
    ["example.com:8080", null],
    ["https://example.com/inbox/fern?m=1", null],
    ["example.com/fern", null],
    ["<b>example.com</b>", null],
    ["exa mple.com", null],
    ["-example.com", null],
    [`${"a".repeat(64)}.com`, null],
    [`${"a.".repeat(130)}com`, null],
    ["", null],
    [undefined, null],
  ])("%s", async (from, name) => {
    await visit({ path: "/learn", from });
    expect(counted()).toMatchObject({ page: "/learn", site: name });
  });

  it("takes 30 names an hour from one network, and the rest as other", async () => {
    const names = [];
    for (let i = 0; i < 32; i += 1) {
      await visit({ path: "/", from: `made-up-${i}.example` });
      names.push(counted().site);
    }
    expect(names.slice(28)).toEqual([
      "made-up-28.example",
      "made-up-29.example",
      "other",
      "other",
    ]);
    await visit(
      { path: "/", from: "news.example.com" },
      { network: "203.0.113.2" },
    );
    expect(counted().site).toBe("news.example.com");
  });
});

describe("POST /api/visits", () => {
  it("answers with nothing, sets no cookie and keeps no network address", async () => {
    const res = await visit(
      { path: "/learn" },
      { "user-agent": "Fern Browser", "accept-language": "de" },
    );
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(counted().written).not.toMatch(/203\.0|Fern|"de"|12:00/);
  });

  it("counts nothing when the browser asks not to be tracked", async () => {
    expect((await visit({ path: "/" }, { dnt: "1" })).status).toBe(204);
    expect(executeRawMock).not.toHaveBeenCalled();
  });

  it("refuses other websites", async () => {
    const res = await visit(
      { path: "/" },
      { origin: "https://elsewhere.test", "sec-fetch-site": "cross-site" },
    );
    expect(res.status).toBe(403);
    expect(executeRawMock).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ path: 7 }], [{ path: "learn" }], [null]])(
    "refuses a body it cannot read: %j",
    async (body) => {
      expect((await visit(body)).status).toBe(400);
      expect(executeRawMock).not.toHaveBeenCalled();
    },
  );

  it("answers the same without a database", async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "");
    expect((await visit({ path: "/" })).status).toBe(204);
    expect(executeRawMock).not.toHaveBeenCalled();
  });

  it("counts 1,000 an hour from one network, and others still count", async () => {
    for (let i = 0; i < 1_001; i += 1) {
      expect((await visit({ path: "/" })).status).toBe(204);
    }
    expect(executeRawMock).toHaveBeenCalledTimes(1_000);
    await visit({ path: "/" }, { network: "203.0.113.2" });
    expect(executeRawMock).toHaveBeenCalledTimes(1_001);
    vi.advanceTimersByTime(HOUR_MS);
    await visit({ path: "/" });
    expect(executeRawMock).toHaveBeenCalledTimes(1_002);
  });

  it("counts 20,000 an hour in all and warns once, without the network", async () => {
    const warned = vi.spyOn(logger, "warn").mockImplementation(() => {});
    for (let i = 0; i < 20_010; i += 1) {
      await visit({ path: "/" }, { network: `198.51.100.${i % 30}` });
    }
    expect(executeRawMock).toHaveBeenCalledTimes(20_000);
    expect(warned).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warned.mock.calls)).not.toContain("198.51.100");
  });

  it("still answers when the total cannot be written, and logs no details", async () => {
    const logged = vi.spyOn(logger, "error").mockImplementation(() => {});
    executeRawMock.mockRejectedValue(new Error("near news.example.com /learn"));
    const res = await visit({ path: "/learn", from: "news.example.com" });
    expect(res.status).toBe(204);
    expect(logged).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(logged.mock.calls)).not.toMatch(/news|learn|203\.0/);
  });

  it("waits one second at most for the database", async () => {
    executeRawMock.mockReturnValue(new Promise(() => {}));
    const answer = visit({ path: "/" });
    await vi.waitFor(() => expect(executeRawMock).toHaveBeenCalled());
    vi.advanceTimersByTime(1_000);
    expect((await answer).status).toBe(204);
  });
});
