import { test, expect, type Page } from "@playwright/test";

/**
 * Notes, on every frame after the address changes, whether the site footer is
 * in view or the page is not at its top.
 */
async function watchNewPage(page: Page) {
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    const from = location.pathname;
    const look = () => {
      if (location.pathname !== from) {
        const footer = document.querySelector("footer:last-of-type");
        const top = footer?.getBoundingClientRect().top ?? 0;
        if (top < innerHeight) seen.push("footer in view");
        if (scrollY !== 0) seen.push(`at ${Math.round(scrollY)}`);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  return () =>
    page.evaluate(() => (window as unknown as { seen: string[] }).seen);
}

for (const width of [390, 1280]) {
  test(`an article opens at its top on a slow connection at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/blog/**", async (route) => {
      if (route.request().headers().rsc) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      await route.continue();
    });
    await page.goto("/learn");
    await expect(page.getByRole("banner").first()).toBeVisible();
    const card = page
      .getByRole("main")
      .locator('a[href="/blog/resolving-active-conflicts"]')
      .filter({ visible: true })
      .first();
    await card.evaluate((link) => link.scrollIntoView({ block: "center" }));
    const place = await page.evaluate(() => window.scrollY);
    expect(place).toBeGreaterThan(800);

    const seenOnFirst = await watchNewPage(page);
    await card.click();
    await expect(page).toHaveURL("/blog/resolving-active-conflicts");
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForTimeout(500);
    expect(await seenOnFirst()).toEqual([]);

    await page.goBack();
    await expect(page).toHaveURL("/learn");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);

    await page.goForward();
    await expect(page).toHaveURL("/blog/resolving-active-conflicts");
    const related = page
      .getByRole("main")
      .locator('a[href^="/blog/"]')
      .filter({ visible: true })
      .last();
    await related.scrollIntoViewIfNeeded();
    const seenOnSecond = await watchNewPage(page);
    await related.click();
    await expect(page).not.toHaveURL("/blog/resolving-active-conflicts");
    await page.waitForTimeout(500);
    expect(await seenOnSecond()).toEqual([]);
  });
}
