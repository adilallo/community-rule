import { expect, test, type Locator, type Page } from "@playwright/test";

/** What is centered beside what on the community steps. */
async function open(page: Page, step: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() =>
    localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({
        title: "Fern Street Garden",
        communityContext: "We grow food together.",
        communityLocation: "Boulder, Colorado",
      }),
    ),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function edges(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return { top: box.y, middle: box.y + box.height / 2 };
}

const heading = (page: Page) => page.locator("main .title-column");
const card = (page: Page) => page.locator("main .title-column + div");

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
  [1920, 1080],
]) {
  test(`the community card and its heading sit in the middle at ${width}`, async ({
    page,
  }) => {
    await open(page, "review", width, height);
    const { middle } = await edges(page.getByRole("main"));
    for (const part of [heading(page), card(page)])
      expect(Math.abs((await edges(part)).middle - middle)).toBeLessThan(1);
  });
}

for (const height of [540, 460]) {
  test(`both start at the top when the card does not fit in ${height}`, async ({
    page,
  }) => {
    await open(page, "review", 1280, height);
    const { top } = await edges(page.getByRole("main"));
    for (const part of [heading(page), card(page)])
      expect(Math.round((await edges(part)).top - top)).toBe(18);
  });
}

for (const width of [390, 1280]) {
  test(`each setup checkbox is centered on its words at ${width}`, async ({
    page,
  }) => {
    await open(page, "setup-questions", width, 800);
    const rows = page.locator("main label");
    await expect(rows).toHaveCount(6);
    for (const row of await rows.all()) {
      const box = await edges(row.getByRole("checkbox"));
      const words = await edges(row.locator("> span").last());
      expect(Math.abs(box.middle - words.middle)).toBeLessThan(1);
    }
  });
}
