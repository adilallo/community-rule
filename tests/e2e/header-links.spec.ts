import { test, expect } from "@playwright/test";

const LINKS = [
  { name: /workshops page/i, path: "/workshops" },
  { name: /learn page/i, path: "/learn" },
  { name: /about page/i, path: "/about" },
];

for (const width of [390, 1280]) {
  test(`header links change the page without loading the site again at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const documents: string[] = [];
    page.on("request", (request) => {
      if (request.isNavigationRequest()) documents.push(request.url());
    });

    const header = page.getByRole("banner");
    for (const { name, path } of LINKS) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await header.getByRole("link", { name }).click();
      await expect(page).toHaveURL(path);
      await expect(page.locator("main h1").first()).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
    expect(documents).toEqual([]);
  });
}
