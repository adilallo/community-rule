import { expect, test } from "@playwright/test";
import press from "../../messages/en/pages/press.json";
import workshops from "../../messages/en/pages/workshops.json";

const PAGES = [
  { path: "/press", heading: press.people.title, small: "left" },
  { path: "/workshops", heading: workshops.whoRunsIt.title, small: "right" },
];

for (const { path, heading, small } of PAGES) {
  for (const width of [320, 390, 768, 1023, 1024, 1280]) {
    const side = width < 1024 ? small : "left";
    test(`the shape on ${path} touches the ${side} edge at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(path);
      test.skip(response?.status() === 404, `${path} is switched off here`);
      const shape = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: heading }) })
        .locator("div[aria-hidden]:has(> img)");
      await expect(shape).toHaveCount(1);
      const box = (await shape.boundingBox())!;
      expect(side === "left" ? box.x : box.x + box.width).toBeCloseTo(
        side === "left" ? 0 : width,
        0,
      );
      expect(box.height).toBeCloseTo(box.width, 0);
      if (width < 1024)
        expect(box.width).toBeCloseTo(width < 640 ? 233 : 419, 0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    });
  }
}
