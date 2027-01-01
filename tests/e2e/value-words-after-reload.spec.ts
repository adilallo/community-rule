import { expect, test, type Page } from "@playwright/test";
import { goBackInDialog } from "./helpers";

const SAVED = "We share the harvest.";
const TYPED = "We share the harvest and the tools.";
const draft = {
  title: "Fern Street Garden",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: SAVED, signals: "Somebody hoards." },
  },
};

const dialog = (page: Page) => page.getByRole("dialog");

async function openValue(page: Page) {
  await page
    .getByRole("main")
    .getByRole("button", { name: "Ecology", exact: true })
    .click();
  await expect(dialog(page)).toBeVisible();
}

async function start(page: Page) {
  // The browser asks before it reloads over typed words.
  page.on("dialog", (question) => void question.accept());
  await page.goto("/create/core-values", { waitUntil: "networkidle" });
  await openValue(page);
}

async function typeMeaning(page: Page, words = TYPED) {
  await dialog(page)
    .getByRole("button", { name: /^What does this value mean/ })
    .click();
  await dialog(page).getByRole("textbox").fill(words);
}

const storedMeaning = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "{}")
        .coreValueDetailsByChipId?.ecology?.meaning,
  );

test.beforeEach(async ({ page }) => {
  await page.goto("/site-map");
  await page.evaluate(
    (value) => localStorage.setItem("create-flow-anonymous", value),
    JSON.stringify(draft),
  );
});

test("words typed in a value stay after a reload until Save", async ({
  page,
}) => {
  await start(page);
  await typeMeaning(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(dialog(page).getByText(TYPED)).toBeVisible();
  expect(await storedMeaning(page)).toBe(SAVED);

  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  await expect.poll(() => storedMeaning(page)).toBe(TYPED);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("main")).toBeVisible();
  await expect(dialog(page)).toBeHidden();
});

test("Discard after a reload drops the words for good", async ({ page }) => {
  await start(page);
  await typeMeaning(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(dialog(page).getByText(TYPED)).toBeVisible();
  // The browser's Back asks as it did before the reload.
  await goBackInDialog(page);
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/\/create\/core-values/);

  await page.reload({ waitUntil: "networkidle" });
  await openValue(page);
  await expect(dialog(page).getByText(SAVED)).toBeVisible();
});

test("a second tab does not write over the words", async ({
  page,
  context,
}) => {
  await start(page);
  await typeMeaning(page);
  const second = await context.newPage();
  await start(second);
  await expect(dialog(second).getByText(SAVED)).toBeVisible();
  await typeMeaning(second, "Typed in the second tab.");

  await page.reload({ waitUntil: "networkidle" });
  await expect(dialog(page).getByText(TYPED)).toBeVisible();
  await second.reload({ waitUntil: "networkidle" });
  await expect(
    dialog(second).getByText("Typed in the second tab."),
  ).toBeVisible();
});

test("words typed in Customize stay after a reload", async ({ page }) => {
  await start(page);
  await dialog(page).getByRole("button", { name: "Value options" }).click();
  await page.getByRole("menuitem", { name: "Customize" }).click();
  await dialog(page).getByRole("textbox").fill("Care for the soil");
  await page.reload({ waitUntil: "networkidle" });
  await expect(dialog(page).getByRole("textbox")).toHaveValue(
    "Care for the soil",
  );
});

for (const width of [320, 390, 639]) {
  test(`every part of Customize fits at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await start(page);
    await dialog(page).getByRole("button", { name: "Value options" }).click();
    await page.getByRole("menuitem", { name: "Customize" }).click();
    const next = dialog(page).getByRole("button", { name: "Next" });
    await next.click();
    await next.click();
    // All three dots show: what is in the middle of each belongs to the dots.
    const dots = dialog(page).getByRole("progressbar", { name: /^Step 3/ });
    await expect(dots.locator("svg")).toHaveCount(3);
    for (const dot of await dots.locator("svg").all()) {
      const isOnTop = await dot.evaluate((el) => {
        const { left, top, width: size } = el.getBoundingClientRect();
        const hit = document.elementFromPoint(left + size / 2, top + size / 2);
        return Boolean(hit?.closest('[role="progressbar"]'));
      });
      expect(isOnTop).toBe(true);
    }

    await dialog(page)
      .getByRole("button", { name: /^Add your own section/ })
      .click();
    const kinds = ["Text", "Choices", "File", "Percentage"];
    const frame = (await dialog(page).boundingBox())!;
    const boxes = [];
    for (const name of kinds) {
      const kind = dialog(page).getByRole("button", {
        name,
        exact: true,
      });
      const box = (await kind.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(frame.x);
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
      for (const other of boxes) {
        const isApart =
          box.x >= other.x + other.width - 0.5 ||
          other.x >= box.x + box.width - 0.5 ||
          box.y >= other.y + other.height - 0.5 ||
          other.y >= box.y + box.height - 0.5;
        expect(isApart, `${name} lies over another kind`).toBe(true);
      }
      boxes.push(box);
    }

    await dialog(page)
      .getByRole("button", { name: "Text", exact: true })
      .click();
    await dialog(page).getByRole("textbox").first().fill("Tools");
    await dialog(page).getByRole("button", { name: "Done" }).click();
    await page.keyboard.press("Escape");
    for (const name of ["Discard", "Keep"]) {
      const answer = page.getByRole("button", { name, exact: true });
      expect((await answer.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    }
  });
}
