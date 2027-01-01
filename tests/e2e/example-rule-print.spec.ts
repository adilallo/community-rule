import { expect, test } from "@playwright/test";
import { ruleTop } from "./helpers";

for (const slug of [
  "mutual-aid-colorado",
  "food-not-bombs",
  "boulder-county-street-medics",
])
  test(`the ${slug} Rule prints to its last word`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/use-cases/${slug}/rule`);
    await expect(page.locator("h1:visible")).toBeVisible();
    await page.emulateMedia({ media: "print" });

    const cutOff = await page.locator("main").evaluate((main) =>
      [main, ...main.querySelectorAll<HTMLElement>("*")]
        .filter((el) => el.clientHeight > 40)
        .filter((el) => getComputedStyle(el).overflowY !== "visible")
        .filter((el) => el.scrollHeight > el.clientHeight + 1)
        .map((el) => `${el.tagName} ${el.className}`),
    );
    expect(cutOff).toEqual([]);

    const text = page.locator("main p:visible").last();
    const end = await text.evaluate(
      (el) => el.getBoundingClientRect().bottom + scrollY,
    );
    expect(end).toBeGreaterThan(800);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBeGreaterThanOrEqual(Math.floor(end));

    // As wide as a sheet of paper between its margins.
    await page.setViewportSize({ width: 720, height: 960 });
    const { room, logo, description, section } = await ruleTop(page);
    expect(logo.y - room).toBeCloseTo(32, 0);
    expect(section.y - description!.bottom).toBeCloseTo(40, 0);
    expect(section.bottom).toBeLessThan(960);
  });
