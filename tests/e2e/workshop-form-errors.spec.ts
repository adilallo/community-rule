import { test, expect, type Locator, type Page } from "@playwright/test";
import workshops from "../../messages/en/pages/workshops.json";

const copy = workshops.signup;

async function fill(page: Page) {
  await page.getByLabel(copy.challenges.options[0].label).check();
  for (const [name, value] of Object.entries({
    organizationName: "Test Housing Co-op",
    contactName: "Test Person",
    email: "person@example.org",
  })) {
    await page.locator(`[name="${name}"]`).fill(value);
  }
  await page
    .locator('[name="organizationKind"]')
    .selectOption({ label: "Housing co-op" });
  await page.locator('[name="memberCount"]').selectOption({ index: 1 });
}

/** Where the first line of text in a box stands. */
const baseline = (box: Locator) =>
  box.evaluate((el) => {
    const words = document
      .createTreeWalker(el, NodeFilter.SHOW_TEXT)
      .nextNode() as Text;
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    const line = document.createElement("span");
    words.replaceWith(line);
    line.append(mark, words);
    const { bottom } = mark.getBoundingClientRect();
    line.replaceWith(words);
    return bottom;
  });

for (const width of [390, 768, 1280]) {
  test(`a menu is gray until something is chosen at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/workshops");
    const menu = page.locator('[name="organizationKind"]');
    await expect(menu).toHaveCSS("color", "rgb(164, 164, 164)");
    await menu.selectOption({ label: "Housing co-op" });
    await expect(menu).toHaveCSS("color", "rgb(255, 255, 255)");
  });

  test(`a failed send says so beside the button at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/api/workshop-signup", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.abort();
    });
    await page.goto("/workshops");
    await fill(page);

    const button = page.locator('form button[type="submit"]');
    await button.scrollIntoViewIfNeeded();
    const before = (await button.boundingBox())!;
    await button.click();
    await expect(button).toHaveText(copy.sending);
    expect((await button.boundingBox())!.width).toBeCloseTo(before.width, 0);

    const words = page.getByText(copy.errors.failed);
    await expect(words).toBeInViewport({ ratio: 1 });
    await expect(button).toBeFocused();
    await expect(button).toHaveText(copy.send);
    const after = (await button.boundingBox())!;
    expect(after.width).toBeCloseTo(before.width, 0);
    const line = (await words.boundingBox())!;
    expect(line.x - after.x - after.width).toBeCloseTo(16, 0);
    expect(await baseline(words)).toBeCloseTo(await baseline(button), 0);
    await expect(page.locator('[name="email"]')).toHaveValue(
      "person@example.org",
    );
  });

  test(`an empty form is not sent at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    let requests = 0;
    await page.route("**/api/workshop-signup", (route) => {
      requests += 1;
      return route.abort();
    });
    await page.goto("/workshops");
    await page.locator('form button[type="submit"]').click();
    const first = page.getByLabel(copy.challenges.options[0].label);
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport();
    await expect(page.getByText(copy.errors.challenges)).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByText(copy.errors.organizationName)).toBeVisible();
    await expect(page.getByText(copy.errors.email)).toBeVisible();
    expect(requests).toBe(0);
  });
}
