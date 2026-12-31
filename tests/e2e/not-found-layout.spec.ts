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
  const pictures = main.locator("svg[viewBox]:has(ellipse)");
  expect(await pictures.filter({ visible: true }).count()).toBe(1);
  return {
    headerEnd: header.y + header.height,
    picture: await box(pictures.filter({ visible: true })),
    numeral: await box(main.getByText(copy.codeTitle, { exact: true })),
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
    nameType: await main
      .getByRole("list")
      .getByRole("link")
      .first()
      .evaluate((link) => {
        const { fontFamily, fontSize, lineHeight, fontWeight } =
          getComputedStyle(link);
        const family = /bricolage/i.test(fontFamily) ? "Bricolage" : "Inter";
        return `${family} ${fontSize}/${lineHeight} ${fontWeight}`;
      }),
    scrollWidth: await page.evaluate(
      () => document.documentElement.scrollWidth,
    ),
  };
};

for (const width of [320, 360, 390, 639]) {
  test(`the page for a wrong address fills a phone at ${width}`, async ({
    page,
  }) => {
    const seen = await open(page, width, 844);
    const room = width - 40;
    expect(seen.picture.width).toBeCloseTo(Math.min(298, room), 0);
    expect(seen.picture.x + seen.picture.width / 2).toBeCloseTo(width / 2, 0);
    // The petals stand over the numeral, not behind it.
    expect(seen.numeral.y - seen.picture.y - seen.picture.height).toBeCloseTo(
      32,
      0,
    );
    expect(seen.numeral.height).toBeCloseTo(220, 0);
    for (const button of [seen.home, seen.templates]) {
      expect(button.x).toBeCloseTo(20, 0);
      expect(button.width).toBeCloseTo(room, 0);
      expect(button.height).toBeCloseTo(44, 0);
    }
    expect(seen.templates.y - seen.home.y).toBeCloseTo(56, 0);
    expect(seen.arrows).toBe(1);
    expect(seen.nameType).toBe("Inter 16px/20px 500");
    expect(seen.scrollWidth).toBe(width);
  });
}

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
    expect(seen.nameType).toBe("Inter 16px/20px 500");
    expect(seen.scrollWidth).toBe(width);
  });
}

test("a low window keeps the whole picture under the header", async ({
  page,
}) => {
  const seen = await open(page, 768, 480);
  expect(seen.picture.y).toBeGreaterThanOrEqual(seen.headerEnd);
});

for (const width of [1024, 1280]) {
  test(`the page for a wrong address keeps its large buttons at ${width}`, async ({
    page,
  }) => {
    const seen = await open(page, width, 900);
    expect(seen.home.height).toBeCloseTo(44, 0);
    expect(seen.templates.height).toBeCloseTo(44, 0);
    expect(seen.templates.y).toBeCloseTo(seen.home.y, 0);
    expect(seen.arrows).toBe(1);
    expect(seen.nameType).toBe("Bricolage 16px/22px 700");
    expect(seen.scrollWidth).toBe(width);
  });
}

for (const width of [320, 390, 768, 1280]) {
  test(`the page for a wrong address holds text at twice its size at ${width}`, async ({
    page,
  }) => {
    await open(page, width, 900);
    const cut = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      const sizes = [...main.querySelectorAll<HTMLElement>("*")]
        .filter((element) => element instanceof HTMLElement)
        .map((element) => {
          const { fontSize, lineHeight } = getComputedStyle(element);
          return { element, fontSize, lineHeight };
        });
      for (const { element, fontSize, lineHeight } of sizes) {
        element.style.fontSize = `calc(${fontSize} * 2)`;
        if (lineHeight !== "normal")
          element.style.lineHeight = `calc(${lineHeight} * 2)`;
      }
      // The numeral is a picture: the heading under it says the same.
      return [
        ...main.querySelectorAll<HTMLElement>("h1, p:not([aria-hidden]), a"),
      ]
        .filter((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const text = range.getBoundingClientRect();
          const own = element.getBoundingClientRect();
          return (
            text.left < 0 ||
            text.right > innerWidth ||
            text.bottom > own.bottom + 1
          );
        })
        .map((element) => element.textContent);
    });
    expect(cut).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
