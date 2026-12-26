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

test("Home's header and hero replace the old page together, also when Home's data is late", async ({
  page,
}) => {
  await page.goto("/about");
  await page.waitForLoadState("networkidle");

  let late = 0;
  await page.route(
    (url) => url.pathname === "/" && url.searchParams.has("_rsc"),
    async (route) => {
      late += 1;
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    },
  );
  await page.evaluate(() => {
    const seen = new Set<string>();
    const look = () => {
      const tab = document.querySelector('header img[src*="/union-"]');
      const hero = document.querySelector(
        'main [data-figma-node="18477-15473"] h1',
      );
      const heading = document.querySelector("main h1");
      seen.add(
        `${tab ? "Home" : "old"} header, ${hero ? "Home" : heading ? "old" : "empty"} page`,
      );
      document.body.dataset.seen = [...seen].join("; ");
      requestAnimationFrame(look);
    };
    look();
  });
  await page.getByRole("banner").getByRole("link").first().click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#main-content h1:focus")).toHaveCount(1);
  expect(late).toBeGreaterThan(0);
  await expect(page.locator("body")).toHaveAttribute(
    "data-seen",
    "old header, old page; Home header, Home page",
  );
});
