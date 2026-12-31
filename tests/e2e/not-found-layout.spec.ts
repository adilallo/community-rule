import { expect, test, type Page } from "@playwright/test";
import copy from "../../messages/en/pages/notFoundPage.json";

const open = async (page: Page, width: number, height: number) => {
  await page.setViewportSize({ width, height });
  await page.goto("/no-such-page");
  await page.evaluate(() => document.fonts.ready);
  const main = page.getByRole("main");
  const box = async (locator: ReturnType<Page["locator"]>) =>
    (await locator.boundingBox())!;
  const header = await box(page.getByRole("banner"));
  return {
    headerEnd: header.y + header.height,
    picture: await box(main.locator('svg[viewBox="0 0 1636 645"]')),
    home: await box(main.getByRole("link", { name: copy.goHomeCta })),
    templates: await box(
      main.getByRole("link", { name: copy.browseTemplatesCta }),
    ),
    arrows: await main
      .getByRole("link", { name: copy.goHomeCta })
      .locator("svg")
      .filter({ visible: true })
      .count(),
    names: await box(main.getByRole("list")),
    scrollWidth: await page.evaluate(
      () => document.documentElement.scrollWidth,
    ),
  };
};

for (const width of [640, 768, 1023]) {
  test(`the page for a wrong address stands in the middle at ${width}`, async ({
    page,
  }) => {
    const seen = await open(page, width, 1024);
    expect(Math.abs(seen.picture.width - 514)).toBeLessThanOrEqual(2);
    expect(
      Math.abs(seen.picture.x + seen.picture.width / 2 - width / 2),
    ).toBeLessThanOrEqual(1);
    const above = seen.picture.y - seen.headerEnd;
    const below = 1024 - seen.names.y - seen.names.height;
    expect(above).toBeGreaterThan(64);
    expect(Math.abs(above - below)).toBeLessThanOrEqual(2);
    expect(seen.home.height).toBeCloseTo(30, 0);
    expect(seen.templates.height).toBeCloseTo(30, 0);
    expect(seen.templates.y).toBeCloseTo(seen.home.y, 0);
    expect(seen.arrows).toBe(0);
    expect(seen.scrollWidth).toBe(width);
  });
}

test("a low window keeps the whole picture under the header", async ({
  page,
}) => {
  const seen = await open(page, 768, 480);
  expect(seen.picture.y).toBeGreaterThanOrEqual(seen.headerEnd);
});

for (const width of [390, 1024, 1280]) {
  test(`the page for a wrong address keeps its large buttons at ${width}`, async ({
    page,
  }) => {
    const seen = await open(page, width, 900);
    expect(seen.home.height).toBeCloseTo(44, 0);
    expect(seen.templates.height).toBeCloseTo(44, 0);
    expect(seen.arrows).toBe(1);
    expect(seen.scrollWidth).toBe(width);
  });
}
