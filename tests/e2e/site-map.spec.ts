import { test, expect } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`the site map's Press link opens /press at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/site-map");
    await page
      .getByRole("region", { name: "About", exact: true })
      .getByRole("link", { name: "Press", exact: true })
      .click();
    await expect(page).toHaveURL(/\/press$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Press", exact: true }),
    ).toBeVisible();
  });
}
