import { test, expect } from "@playwright/test";

const pressEnabled = process.env.E2E_PRESS === "true";

test("the site map loads its stylesheet and public banner", async ({
  page,
}) => {
  const response = await page.goto("/site-map");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["content-security-policy"]).toContain(
    "upgrade-insecure-requests",
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        Array.from(document.styleSheets).some(
          (sheet) =>
            sheet.href?.startsWith(`${location.origin}/_next/static/`) &&
            sheet.cssRules.length > 0,
        ),
      ),
    )
    .toBe(true);
  const banner = page.locator('main header img[src^="/assets/"]');
  await expect(banner).toHaveJSProperty("complete", true);
  expect(
    await banner.evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
});

for (const [width, height] of [
  [390, 371.4],
  [768, 252],
  [1280, 196],
]) {
  test(`the site map's banner is ${height} high at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/site-map");
    const banner = await page.locator("main header").boundingBox();
    expect(banner!.height).toBeCloseTo(height, 0);
  });
}

for (const width of [390, 1280]) {
  const state = pressEnabled
    ? "opens /press"
    : "omits Press and /press returns 404";
  test(`the site map ${state} at ${width}`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/site-map");
    const about = page.getByRole("region", { name: "About", exact: true });
    await expect(about).toBeVisible();
    const press = about.getByRole("link", { name: "Press", exact: true });
    const response = await request.get("/press", { maxRedirects: 0 });
    if (!pressEnabled) {
      await expect(press).toHaveCount(0);
      await expect(page.locator('a[href="/press"]')).toHaveCount(0);
      expect(response.status()).toBe(404);
      return;
    }

    expect(response.status()).toBe(200);
    await expect(press).toHaveAttribute("href", "/press");
    await press.click();
    await expect(page).toHaveURL(/\/press$/);
    await expect(
      page.locator('meta[name="robots"][content*="noindex"]').first(),
    ).toBeAttached();
    await expect(
      page.getByRole("heading", { level: 1, name: "Press", exact: true }),
    ).toBeVisible();
  });
}
