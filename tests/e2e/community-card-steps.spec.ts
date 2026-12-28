import { expect, test, type Page } from "@playwright/test";

const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  communityLocation: "Boulder, Colorado",
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedMaturityIds: ["established"],
  setupTraits: { risky: true },
};

/** The steps that name their answer on the button keep doing so. */
const CONFIRM = /^Confirm( name| description| place| size)?$/;

const press = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name }).click();
const opener = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });

/** Playwright's Firefox ignores the first Back after a reload, on any page. */
async function browserBack(page: Page, to: RegExp) {
  await expect(async () => {
    if (!to.test(page.url())) await page.goBack();
    await expect(page).toHaveURL(to, { timeout: 2000 });
  }).toPass();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((draft) => {
    if (!localStorage.getItem("create-flow-anonymous"))
      localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
  }, DRAFT);
  await page.goto("/create/review", { waitUntil: "networkidle" });
});

for (const [name, path] of [
  ["Edit logo|Add logo", "community-upload"],
  ["Edit name", "community-name"],
  ["Edit description", "community-context"],
  ["Edit place", "community-place"],
  ["Change kind, Mutual aid", "community-structure"],
  ["Change size, 13 to 100 members", "community-size"],
  ["Add to Good to know|^Change Good to know", "setup-questions"],
] as const) {
  test(`${path} confirms and goes back to the card`, async ({ page }) => {
    const pressed = opener(page, new RegExp(name)).first();
    const id = await pressed.getAttribute("id");
    await pressed.click();
    await expect(page).toHaveURL(new RegExp(`/create/${path}\\?`));
    for (const other of ["Next", "Skip", "Continue"])
      await expect(
        page.getByRole("button", { name: other, exact: true }),
      ).toHaveCount(0);
    await press(page, CONFIRM);
    await expect(page).toHaveURL(/\/create\/review$/);
    await expect(page.locator(`[id="${id}"]`)).toBeFocused();
  });
}

test("a confirmed size stays after a reload and the browser's Back", async ({
  page,
}) => {
  await press(page, /^Change size/);
  await page.getByRole("radio", { name: "More than 100" }).click();
  await press(page, CONFIRM);
  await expect(
    opener(page, "Change size, More than 100 members"),
  ).toBeFocused();
  await page.reload();
  await expect(
    opener(page, "Change size, More than 100 members"),
  ).toBeVisible();
  await browserBack(page, /community-size/);
  await expect(page.getByRole("radio", { checked: true })).toHaveText(
    "More than 100",
  );
  await page.goto("/create/review");
  await expect(
    opener(page, "Change size, More than 100 members"),
  ).toBeVisible();
});

for (const back of ["the footer's", "the browser's"]) {
  for (const reloads of [false, true]) {
    test(`${back} Back leaves the answer as it was${reloads ? " after a reload" : ""}`, async ({
      page,
    }) => {
      await press(page, /^Change size/);
      await page.getByRole("radio", { name: "More than 100" }).click();
      if (reloads) {
        await expect
          .poll(() =>
            page.evaluate(() => localStorage.getItem("create-flow-anonymous")),
          )
          .toContain("oneHundredToOneHundredK");
        await page.reload({ waitUntil: "networkidle" });
        await expect(page.getByRole("radio", { checked: true })).toHaveText(
          "More than 100",
        );
      }
      if (back === "the footer's") await press(page, /^Back$/);
      else await browserBack(page, /\/create\/review$/);
      await expect(page).toHaveURL(/\/create\/review$/);
      await expect(
        opener(page, "Change size, 13 to 100 members"),
      ).toBeFocused();
      await page.reload();
      await expect(
        opener(page, "Change size, 13 to 100 members"),
      ).toBeVisible();
    });
  }
}
