import { test, expect } from "@playwright/test";

// The card's larger size brings larger section names. Home keeps the small ones.
for (const width of [390, 640, 1024, 1280]) {
  test(`the team's Rule on Home keeps small section names at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const name = page.getByRole("article").getByText("Values", { exact: true });
    await expect(name).toHaveCSS("font-size", "14px");
    await expect(name).toHaveCSS("line-height", "20px");
    await expect(name).toHaveCSS("font-weight", "400");
  });
}
