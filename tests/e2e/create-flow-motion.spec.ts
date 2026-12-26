import { expect, test, type Page } from "@playwright/test";

/** Where things stand after a press while creating a Rule, and what a slow press says. */
async function open(
  page: Page,
  step: string,
  width: number,
  height: number,
  answers: object = {},
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    (draft) => {
      if (!localStorage.getItem("create-flow-anonymous"))
        localStorage.setItem("create-flow-anonymous", draft);
    },
    JSON.stringify({
      title: "Fern Street Garden",
      communityContext: "We grow food together.",
      communityLocation: "Boulder, Colorado",
      ...answers,
    }),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

const scrolledTo = (page: Page) =>
  page.evaluate(() => [
    window.scrollY,
    ...[
      "[data-create-flow-main]",
      "[data-create-flow-keep-place-scroll]",
      "[data-create-flow-rule-column]",
    ].map((box) => document.querySelector(box)?.scrollTop ?? 0),
  ]);

/** The page glides, so it is read once two readings in a row are the same. */
async function standsStill(page: Page) {
  let before = "";
  await expect(async () => {
    const now = JSON.stringify(await scrolledTo(page));
    const isSame = now === before;
    before = now;
    expect(isSame).toBe(true);
  }).toPass({ intervals: [150] });
}

for (const [width, height] of [
  [390, 844],
  [1280, 800],
]) {
  test(`Back from the step after comes back to the same place at ${width}`, async ({
    page,
  }) => {
    await open(page, "membership-methods", width, height);
    await button(page, /^See all/).click();
    const cards = page.locator("[data-card-id]");
    await expect(button(page, "Search")).toBeVisible();
    await cards.last().scrollIntoViewIfNeeded();
    await standsStill(page);
    const before = await cards.last().boundingBox();
    expect(Math.max(...(await scrolledTo(page)))).toBeGreaterThan(0);

    await button(page, "Confirm").click();
    await expect(page).toHaveURL(/decision-approaches/);
    await button(page, "Back").click();
    await expect(page).toHaveURL(/membership-methods/);
    await expect(async () => {
      const after = await cards.last().boundingBox();
      expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);
    }).toPass({ timeout: 3000 });
  });

  test(`the footer stays where it is from step to step at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-name", width, height);
    const places = () =>
      page.evaluate(() => {
        const footer = [...document.querySelectorAll("footer")].at(-1)!;
        const back = [...footer.querySelectorAll("button")].find(
          ({ textContent }) => textContent?.trim() === "Back",
        )!;
        return [footer, back].map((part) => {
          const { x, y, height } = part.getBoundingClientRect();
          return [x, y, height].map(Math.round);
        });
      });
    const before = await places();
    await button(page, "Confirm name").click();
    await expect(button(page, "Confirm description")).toBeVisible();
    expect(await places()).toEqual(before);
    await button(page, "Confirm description").click();
    await expect(page).not.toHaveURL(/community-context/);
    expect(await places()).toEqual(before);
  });
}

for (const [width, height] of [
  [390, 844],
  [320, 568],
]) {
  test(`Next moves to the question without an answer at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-structure", width, height, {
      selectedOrganizationTypeIds: ["mutualAid"],
    });
    await button(page, "Next").click();
    const error = page.getByText("Pick one to continue.").first();
    await expect(error).toBeVisible();
    await standsStill(page);
    const words = (await error.boundingBox())!;
    const footer = (await page.locator("footer").last().boundingBox())!;
    expect(words.y).toBeGreaterThan(0);
    expect(words.y + words.height).toBeLessThanOrEqual(footer.y);
    await expect(
      page
        .getByRole("radiogroup", {
          name: "How long your community has existed",
        })
        .locator(":focus"),
    ).toHaveCount(1);
  });
}

test("Next moves nothing when the open question already shows", async ({
  page,
}) => {
  await open(page, "community-size", 1280, 800);
  const before = await scrolledTo(page);
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  await button(page, "Confirm size").click();
  await expect(page.getByText("Pick one to continue.").first()).toBeVisible();
  await standsStill(page);
  expect(await scrolledTo(page)).toEqual(before);
  expect(await page.getByRole("heading", { level: 1 }).boundingBox()).toEqual(
    title,
  );
});

test("the button says Opening while the next step is slow to come", async ({
  page,
}) => {
  await open(page, "community-name", 1280, 800);
  await page.route(/_rsc=/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  const confirm = button(page, "Confirm name");
  const { width } = (await confirm.boundingBox())!;
  await confirm.click();
  const opening = page.locator("footer").getByRole("button", {
    name: "Opening",
  });
  await expect(opening).toBeVisible();
  await expect(page).toHaveURL(/community-name/);
  expect((await opening.boundingBox())!.width).toBeCloseTo(width, 0);
  await expect(page).toHaveURL(/community-context/);
  await expect(opening).toHaveCount(0);
});
