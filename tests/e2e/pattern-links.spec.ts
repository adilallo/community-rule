import { test, expect } from "@playwright/test";

/** The contents list and the drawing of the tent name every pattern once each. */
const PATTERNS = 18;

for (const width of [320, 390, 768, 1280]) {
  test(`every pattern link on Structure Before Crisis reaches its pattern at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/blog/structure-before-crisis");
    const links = page
      .getByRole("main")
      .locator('a[href^="#pattern-"]')
      .filter({ visible: true });
    await expect(links).toHaveCount(2 * PATTERNS);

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
    expect(new Set(reached).size).toBe(PATTERNS);
  });
}
