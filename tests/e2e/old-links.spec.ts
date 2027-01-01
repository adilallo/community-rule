import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const MISSING = "Page not found";

test.describe("links to saved Rules on the earlier site", () => {
  test.skip(databaseUrl === "", "Needs the server's disposable database.");

  const number = `16${randomInt(10 ** 11, 2 * 10 ** 11 - 1)}`;
  const removed = `${number}-removed`;
  let prisma: PrismaClient;

  test.beforeAll(async () => {
    prisma = new PrismaClient({ datasourceUrl: databaseUrl });
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.archivedRule.createMany({
        data: [
          {
            id: number,
            title: "Fern Street Garden",
            summary: "How we share the garden.",
            modules: [
              {
                name: "Council",
                kind: "structure",
                text: "Five people.\n\nThey meet <b>monthly</b>.",
                settings: [{ name: "Quorum", value: "3" }],
                modules: [
                  {
                    name: "Voting",
                    kind: "decision",
                    text: "By hand.",
                    settings: [],
                    modules: [],
                  },
                ],
              },
              {
                name: "Values",
                kind: "culture",
                text: "A".repeat(300),
                settings: [],
                modules: [],
              },
            ],
          },
          {
            id: removed,
            title: "",
            summary: "",
            modules: [],
            removedAt: new Date(),
          },
        ],
      }),
    );
  });

  test.afterAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.archivedRule.deleteMany({ where: { id: { in: [number, removed] } } }),
    );
    await prisma.$disconnect();
  });

  for (const width of [320, 1280]) {
    test(`open the Rule to read only, ${width} wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/create/?r=${number}`);
      await expect(page).toHaveURL((url) =>
        [url.pathname, url.search].join("").endsWith(`/archive/${number}`),
      );
      const main = page.getByRole("main");
      await expect(
        main.getByRole("heading", { level: 1, name: "Fern Street Garden" }),
      ).toBeVisible();
      await expect(
        main.getByText(
          "You can read it here, but it can no longer be changed.",
        ),
      ).toBeVisible();
      await expect(main.getByText("They meet <b>monthly</b>.")).toBeVisible();
      await expect(main.getByText("By hand.")).toBeVisible();
      await expect(main.getByRole("link")).toHaveCount(0);
      await expect(main.getByRole("textbox")).toHaveCount(0);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBe(0);
    });
  }

  test("give the same missing page for every other number", async ({
    page,
  }) => {
    for (const asked of [
      removed,
      "1",
      "no such rule",
      "//example.org",
      "%00",
    ]) {
      const response = await page.goto(
        `/create?r=${asked === "%00" ? asked : encodeURIComponent(asked)}`,
      );
      expect(response?.status(), asked).toBe(404);
      await expect(page.getByRole("heading", { level: 1 }), asked).toHaveText(
        MISSING,
      );
    }
  });
});

test("a link without a number, or with another question, starts a new Rule", async ({
  page,
}) => {
  for (const link of ["/create", "/create/?r=", "/create?utm_source=mail"]) {
    await page.goto(link);
    await expect(page, link).toHaveURL(/\/create\/informational/);
  }
});

test("old pages lead to the new ones", async ({ request }) => {
  for (const [from, to] of [
    ["/templates/jury.html", "/create/review-template/sortition-jury"],
    ["/create/?r=petition", "/create/review-template/petition"],
    ["/library/", "/learn"],
    ["/about/faq/", "/learn"],
    ["/modules/council/", "/templates"],
    ["/book/", "/assets/marketing/governance-booklet.pdf"],
  ]) {
    const response = await request.get(from);
    expect(response.status(), from).toBe(200);
    expect(new URL(response.url()).pathname, from).toBe(to);
  }
});
