import { expect, test, type Page } from "@playwright/test";

/** The value card's rows and steps, and Enter and focus in Customize. */
const long =
  "We share the harvest with every house on the street and leave the last beds for whoever comes late. ".repeat(
    4,
  );
const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: { ecology: { meaning: long, signals: "" } },
};

async function openValue(page: Page) {
  await page.addInitScript(
    (value) => localStorage.setItem("create-flow-anonymous", value),
    JSON.stringify(draft),
  );
  await page.goto("/create/core-values", { waitUntil: "networkidle" });
  await page
    .getByRole("main")
    .getByRole("button", { name: /^Ecology/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
}
const rows = (page: Page) =>
  page.getByRole("dialog").locator("button[aria-describedby][data-figma-node]");

for (const width of [1280, 390, 320]) {
  test(`value rows fit at ${width}`, async ({
    page,
    browserName,
    isMobile,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openValue(page);
    await expect(rows(page)).toHaveCount(2);
    const dialog = (await page.getByRole("dialog").boundingBox())!;
    for (const row of await rows(page).all()) {
      const box = (await row.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(dialog.x);
      expect(box.x + box.width).toBeLessThanOrEqual(dialog.x + dialog.width);
      const mark = (await row.locator("svg").first().boundingBox())!;
      const words = (await row.locator("[id]").first().boundingBox())!;
      expect(Math.round(mark.x - box.x)).toBe(12);
      expect(Math.round(words.x - box.x)).toBe(40);
      expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
    }
    const [first, second] = await rows(page).all();
    // However long the meaning, its row shows two lines of it.
    if (width === 1280)
      expect(Math.round((await first.boundingBox())!.height)).toBe(100);
    // A phone has no pointer to hover with and no Tab key.
    if (isMobile) return;
    await first.hover();
    expect(
      await first.evaluate((el) => getComputedStyle(el).outlineColor),
    ).toBe("rgb(253, 250, 168)");
    expect(
      await second.evaluate((el) => getComputedStyle(el).outlineColor),
    ).toBe("rgb(48, 48, 48)");
    // Safari's Tab passes over buttons unless Option is held.
    await second.press(
      browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab",
    );
    await expect(first).toBeFocused();
  });
}

test("a value step returns to its row and asks about changed words", async ({
  page,
  isMobile,
}) => {
  await openValue(page);
  await rows(page).nth(1).click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await expect(field).toBeFocused();
  const discard = page.getByRole("button", { name: "Discard", exact: true });
  const keep = page.getByRole("button", { name: "Keep editing" });
  await field.fill("Bare beds.");
  for (const leave of [
    () => page.getByRole("button", { name: "Back to Ecology" }).click(),
    // On a phone the dialog fills the screen, so nothing is outside it.
    ...(isMobile ? [] : [() => page.mouse.click(5, 5)]),
    () => page.goBack(),
  ]) {
    await leave();
    await keep.click();
    await expect(discard).toHaveCount(0);
    await expect(field).toHaveValue("Bare beds.");
  }
  await page.keyboard.press("Escape");
  await discard.click();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(1)).toBeFocused();
  await expect(rows(page).nth(1)).not.toContainText("Bare beds.");

  await rows(page).nth(1).click();
  await field.fill("Empty sheds.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(rows(page).nth(1)).toBeFocused();
  await expect(rows(page).nth(1)).toContainText("Empty sheds.");
  expect(Math.round((await rows(page).nth(1).boundingBox())!.height)).toBe(76);
});

for (const label of [/what is your community called/i, /where/i]) {
  test(`Enter in ${label} continues to values with focus on the step`, async ({
    page,
  }) => {
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Customize", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").first().fill("Fern Street Garden");
    await dialog.getByRole("textbox", { name: label }).press("Enter");
    await expect(page).toHaveURL(/\/create\/core-values/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(document.activeElement?.closest("main"))),
      )
      .toBe(true);
  });
}

test("Enter saves a changed community name and focus returns to it", async ({
  page,
}) => {
  await page.addInitScript(
    (value) => localStorage.setItem("create-flow-anonymous", value),
    JSON.stringify(draft),
  );
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Edit Fern Street Garden" }).click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await field.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await field.fill("Juniper Row");
  await field.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit Juniper Row" }),
  ).toBeFocused();
});
