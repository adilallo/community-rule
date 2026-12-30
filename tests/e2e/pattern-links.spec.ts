import { test, expect } from "@playwright/test";

/** The contents list and the drawing of the tent name every pattern once each. */
const PATTERNS = 18;
/** Only the contents list names the three sections. */
const SECTIONS = 3;

for (const width of [320, 390, 768, 1280]) {
  test(`every link inside Structure Before Crisis reaches its heading at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/blog/structure-before-crisis");
    const links = page
      .getByRole("main")
      .locator('article a[href^="#"]')
      .filter({ visible: true });
    await expect(links).toHaveCount(2 * PATTERNS + SECTIONS);

    const reached: string[] = [];
    for (const link of await links.all()) {
      const address = (await link.getAttribute("href"))!;
      await link.click();
      const target = page.locator(address);
      await expect(target).toBeFocused();
      await expect
        .poll(async () => Math.round((await target.boundingBox())!.y))
        .toBe(32);
      reached.push(address);
    }
    expect(new Set(reached).size).toBe(PATTERNS + SECTIONS);
  });
}
