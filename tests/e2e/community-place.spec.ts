import { expect, test, type Page } from "@playwright/test";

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

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
]) {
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
