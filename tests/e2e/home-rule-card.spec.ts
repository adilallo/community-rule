import { test, expect } from "@playwright/test";

for (const width of [390, 640, 1024, 1280]) {
  test(`the team's Rule on Home has its parts' names at one size at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const name = page.getByRole("article").getByText("Values", { exact: true });
    await expect(name).toHaveCSS("font-size", "20px");
    await expect(name).toHaveCSS("line-height", "28px");
    await expect(name).toHaveCSS("font-weight", "700");
  });
}
