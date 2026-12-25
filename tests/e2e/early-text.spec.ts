import { expect, test, type Page } from "@playwright/test";

const DRAFT_KEY = "create-flow-anonymous";
const steps = [
  {
    path: "/create/community-name",
    typed: { "Community name": ["title", "River Repair Club"] },
  },
  {
    path: "/create/community-context",
    typed: {
      "Community description": ["communityContext", "We mend bikes."],
      "Where is your community based?": ["communityLocation", "Leeds"],
    },
  },
  {
    path: "/create/community-save",
    typed: { "Email address": ["communitySaveEmail", "ana@example.org"] },
  },
] as const;

const box = (page: Page, name: string) =>
  page.getByRole("textbox", { name, exact: true });
const saved = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
    DRAFT_KEY,
  );

/** Holds the page's scripts back until `type` is done. */
async function openAndType(
  page: Page,
  path: string,
  type: () => Promise<void>,
) {
  let release = () => {};
  const typed = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await typed;
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  // Autofocus can land between `fill`'s focus and its text, which then goes to
  // the wrong box.
  await expect(page.locator("[autofocus]")).toBeFocused();
  await type();
  const loaded = page.waitForLoadState("networkidle");
  release();
  await loaded;
}

for (const { path, typed } of steps) {
  const boxes = Object.entries(typed);

  test(`${path} keeps text typed before its scripts arrive`, async ({
    page,
  }) => {
    await openAndType(page, path, async () => {
      for (const [name, [, text]] of boxes) await box(page, name).fill(text);
    });
    for (const [name, [field, text]] of boxes) {
      await expect(box(page, name)).toHaveValue(text);
      await expect.poll(async () => (await saved(page))[field]).toBe(text);
    }
  });

  test(`${path} puts early text over the stored answer only`, async ({
    page,
  }) => {
    const [name, [field, text]] = boxes[boxes.length - 1];
    const stored = {
      title: "Fern Street Garden",
      communityContext: "We grow food together.",
      communityLocation: "York",
      communitySaveEmail: "maya@example.org",
    };
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [DRAFT_KEY, JSON.stringify(stored)],
    );
    await openAndType(page, path, () => box(page, name).fill(text));
    await expect(box(page, name)).toHaveValue(text);
    for (const [other, [otherField]] of boxes.slice(0, -1)) {
      await expect(box(page, other)).toHaveValue(stored[otherField]);
    }
    await expect
      .poll(() => saved(page))
      .toMatchObject({ ...stored, [field]: text });
  });
}

test("Confirm description takes early text along", async ({ page }) => {
  await openAndType(page, "/create/community-context", () =>
    box(page, "Community description").fill("We mend bikes."),
  );
  await page.getByRole("button", { name: "Confirm description" }).click();
  await page.waitForURL(/\/create\/(?!community-context)/);
  expect((await saved(page)).communityContext).toBe("We mend bikes.");
});
