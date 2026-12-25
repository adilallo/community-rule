import { test, expect } from "@playwright/test";

test("a link puts focus on the next page's heading, and Back and Forward keep the place", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("body")).toBeFocused();

  const learn = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Learn", exact: true });
  // The click itself can scroll the page a little further.
  await page.evaluate(() =>
    window.addEventListener(
      "click",
      () => (document.body.dataset.place = String(window.scrollY)),
      { capture: true, once: true },
    ),
  );
  await learn.click();

  await expect(page).toHaveURL(/\/learn$/);
  const place = Number(await page.locator("body").getAttribute("data-place"));
  expect(place).toBeGreaterThan(400);
  await expect(page.locator("#main-content h1:focus")).toHaveCount(1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.evaluate(() => window.scrollTo(0, 300));
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(place - 5);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(place + 5);
  await expect(page.locator("#main-content h1:focus")).toHaveCount(0);

  await page.goForward();
  await expect(page).toHaveURL(/\/learn$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
});
