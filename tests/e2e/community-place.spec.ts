import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const place = (
  id: number,
  name: string,
  county: string | null,
  state: string | null,
  country = "United States",
) => ({
  id,
  label: `${name}, ${state ?? country}`,
  name,
  county,
  state,
  country,
});
const PLACES = [
  place(5574991, "Boulder", "Boulder County", "Colorado"),
  place(5574999, "Boulder County", "Boulder County", "Colorado"),
  place(5500539, "Boulder City", "Clark County", "Nevada"),
  place(5640350, "Boulder", "Jefferson County", "Montana"),
  place(2644688, "Leeds", null, null, "United Kingdom"),
];
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
};

const field = (page: Page) =>
  page.getByRole("textbox", { name: "Where is your community based?" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const saved = (page: Page) =>
  page.evaluate(() => {
    const draft = JSON.parse(
      localStorage.getItem("create-flow-anonymous") ?? "{}",
    );
    return [draft.communityLocation ?? null, draft.communityPlace?.id ?? null];
  });

async function open(
  page: Page,
  { path = "community-place", width = 1280, height = 800, draft = {} } = {},
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    (value) => {
      if (!localStorage.getItem("create-flow-anonymous"))
        localStorage.setItem("create-flow-anonymous", value);
    },
    JSON.stringify({ ...DRAFT, ...draft }),
  );
  await page.route("**/api/places/search", async (route) => {
    const text = (route.request().postDataJSON() as { text: string }).text;
    await route.fulfill({
      json: {
        places: PLACES.filter(({ label }) =>
          label.toLowerCase().startsWith(text.trim().toLowerCase()),
        ).slice(0, 4),
      },
    });
  });
  await page.goto(`/create/${path}`, { waitUntil: "networkidle" });
}

test("a picked place goes from the description to the community card", async ({
  page,
}) => {
  await open(page, { path: "community-context" });
  await button(page, "Confirm description").click();
  await expect(field(page)).toBeFocused();
  await expect(button(page, "Skip")).toBeVisible();
  await field(page).fill("Bou");
  await button(page, "Boulder, Montana").click();
  await button(page, "Confirm place").click();
  await expect(page).toHaveURL(/\/create\/community-size$/);
  await page.reload();
  expect(await saved(page)).toEqual(["Boulder, Montana", 5640350]);
  await page.goto("/create/review");
  await expect(page.getByText("Boulder, Montana")).toBeVisible();
});

test("a pick is still there after a reload, without the main button", async ({
  page,
}) => {
  await open(page);
  await field(page).fill("Lee");
  await button(page, "Leeds, United Kingdom").click();
  await expect
    .poll(() => saved(page))
    .toEqual(["Leeds, United Kingdom", 2644688]);
  await page.reload({ waitUntil: "networkidle" });
  await expect(field(page)).toHaveValue("Leeds, United Kingdom");
  await expect(button(page, "Leeds, United Kingdom")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(page, "Confirm place")).toBeVisible();
});

test("words that are not on the list can be kept", async ({ page }) => {
  await open(page);
  await field(page).fill("Front Range");
  await button(page, "Keep Front Range").click();
  await field(page).press("Enter");
  await expect(page).toHaveURL(/\/create\/community-size$/);
  expect(await saved(page)).toEqual(["Front Range", null]);
});

const BOULDER = {
  communityLocation: "Boulder, Colorado",
  communityPlace: PLACES[0],
};

test("a cleared place goes only with Confirm place, also after a reload", async ({
  page,
}) => {
  await open(page, { draft: BOULDER });
  await field(page).fill("");
  await expect(button(page, "Confirm place")).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(field(page)).toHaveValue("Boulder, Colorado");
  expect(await saved(page)).toEqual(["Boulder, Colorado", 5574991]);

  await field(page).fill("Den");
  await expect(button(page, "Skip")).toBeVisible();
  await field(page).fill("");
  await expect(button(page, "Skip")).toHaveCount(0);
  await button(page, "Confirm place").click();
  await expect(page).toHaveURL(/\/create\/community-size$/);
  await expect.poll(() => saved(page)).toEqual([null, null]);
  await page.goto("/create/community-place", { waitUntil: "networkidle" });
  await expect(field(page)).toHaveValue("");
  await expect(button(page, "Skip")).toBeVisible();
});

test("Skip over typed words leaves the saved place", async ({ page }) => {
  await open(page, { draft: BOULDER });
  await field(page).fill("Front Range");
  await button(page, "Skip").click();
  await expect(page).toHaveURL(/\/create\/community-size$/);
  await page.reload();
  expect(await saved(page)).toEqual(["Boulder, Colorado", 5574991]);
});

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
]) {
  test(`Skip is an outline and Confirm place is filled, in one place, at ${width}`, async ({
    page,
  }) => {
    await open(page, { width, height });
    const look = (name: string) =>
      button(page, name).evaluate((el) => {
        const style = getComputedStyle(el);
        const { right, top, height: tall } = el.getBoundingClientRect();
        return {
          fill: style.backgroundColor,
          edge: style.outlineColor,
          at: [right, top, tall],
        };
      });
    // A color change can still be running.
    await expect
      .poll(async () => (await look("Skip")).fill)
      .toBe("rgba(0, 0, 0, 0)");
    const skip = await look("Skip");
    expect(skip.edge).not.toBe("rgba(0, 0, 0, 0)");

    await field(page).fill("Lee");
    await button(page, "Leeds, United Kingdom").click();
    await expect
      .poll(async () => (await look("Confirm place")).fill)
      .toBe("rgb(255, 255, 255)");
    const confirm = await look("Confirm place");
    for (const [index, value] of skip.at.entries())
      expect(confirm.at[index]).toBeCloseTo(value, 1);

    await field(page).fill("Den");
    await expect(button(page, "Skip")).toBeVisible();
    await field(page).press("Enter");
    await expect(page).toHaveURL(/\/create\/community-size$/);
    await expect.poll(() => saved(page)).toEqual([null, null]);
  });

  test(`the matches move nothing and are 44 tall to press at ${width}`, async ({
    page,
  }) => {
    await open(page, { width, height });
    const title = page.getByRole("heading", { level: 1 });
    const before = [
      (await title.boundingBox())!.y,
      (await field(page).boundingBox())!.y,
    ];
    await field(page).fill("Bou");
    const match = button(page, "Boulder City, Nevada");
    await expect(match).toBeVisible();
    expect([
      (await title.boundingBox())!.y,
      (await field(page).boundingBox())!.y,
    ]).toEqual(before);

    const box = (await match.boundingBox())!;
    const middle = box.y + box.height / 2;
    for (const y of [middle - 21, middle + 21])
      expect(
        await match.evaluate(
          (el, at) => el.contains(document.elementFromPoint(at.x, at.y)),
          { x: box.x + box.width / 2, y },
        ),
      ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

/**
 * With the real search and a place of its own in the list. Skipped unless
 * TEST_DATABASE_URL is the one the app under test runs with
 * (docs/testing-guide.md).
 */
test.describe("with the server's list", () => {
  const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
  test.skip(!databaseUrl, "Needs the app's own test database");
  const prisma = new PrismaClient({
    datasourceUrl: databaseUrl || undefined,
    log: [],
  });
  const mark = Array.from({ length: 8 }, () =>
    String.fromCharCode(97 + randomInt(26)),
  ).join("");
  // Above every number GeoNames has given out.
  const listed = place(
    randomInt(2_000_000_000, 2_100_000_000),
    `Fern${mark}`,
    "Oak County",
    "Colorado",
  );
  test.beforeAll(() =>
    onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.place.create({
        data: { ...listed, population: 900, search: `fern${mark}` },
      }),
    ),
  );
  test.afterAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.place.deleteMany({ where: { id: listed.id } }),
    );
    await prisma.$disconnect();
  });

  test("a picked place is saved beside the finished Rule, not in it", async ({
    page,
  }) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${mark}` });
    await page.addInitScript(
      (draft) => {
        if (sessionStorage.getItem("seeded")) return;
        sessionStorage.setItem("seeded", "1");
        localStorage.setItem("create-flow-anonymous", draft);
      },
      JSON.stringify({
        ...DRAFT,
        title: `Garden ${mark}`,
        selectedCoreValueIds: ["ecology"],
        coreValuesChipsSnapshot: [
          { id: "ecology", label: "Ecology", state: "selected" },
        ],
      }),
    );
    await page.goto("/create/community-place", { waitUntil: "networkidle" });
    await field(page).fill(`Fern${mark}, co`);
    await button(page, listed.label).click();
    await button(page, "Confirm place").click();
    await expect(page).toHaveURL(/\/create\/community-size$/);

    await page.goto("/create/confirm-stakeholders", {
      waitUntil: "networkidle",
    });
    await button(page, "Finish without inviting").click();
    await page.waitForURL(/\/create\/completed/);
    const rule = await prisma.publishedRule.findFirstOrThrow({
      where: { title: `Garden ${mark}` },
    });
    expect(rule.communityPlace).toEqual(listed);
    expect(rule.communityLocation).toBe(listed.label);
    expect(rule.document).toMatchObject({ communityLocation: listed.label });
    expect(rule.document).not.toHaveProperty("communityPlace");
  });
});
