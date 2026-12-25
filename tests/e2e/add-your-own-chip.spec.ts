import { expect, test, type Locator } from "@playwright/test";

const look = (control: Locator) =>
  control.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height,
      padding: s.padding,
      fill: s.backgroundColor,
      color: s.color,
      edge: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
      text: `${s.fontSize} ${s.lineHeight} ${s.fontWeight}`,
    };
  });

/** Space from the edge to the plus, and from the end of the words to the edge. */
const spaces = (control: Locator) =>
  control.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const plus = el.querySelector("svg")!.getBoundingClientRect();
    const words = el.lastElementChild!.getBoundingClientRect();
    return {
      before: Math.round(plus.x - box.x),
      plus: Math.round(plus.width),
      between: Math.round(words.x - plus.right),
      after: Math.round(box.right - words.right),
    };
  });

for (const width of [320, 390, 639]) {
  test(`looks like an unselected chip at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/create/community-structure");
    const adds = page.getByRole("button", { name: /^Add your own/ });
    await expect(adds).toHaveCount(2);
    const chip = page.getByRole("button", { name: "Select Local" });
    await page.mouse.move(0, 0);

    for (const add of await adds.all()) {
      expect(await look(add)).toEqual(await look(chip));
      expect(await spaces(add)).toEqual({
        before: 8,
        plus: 12,
        between: 4,
        after: 8,
      });
    }
  });
}

for (const width of [640, 1280]) {
  test(`is a round plus with the chips' edge at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/create/community-structure");
    const add = page.getByRole("button", { name: /^Add your own/ }).first();
    const chip = page.getByRole("button", { name: "Select Local" });
    await page.mouse.move(0, 0);

    const box = (await add.boundingBox())!;
    expect(box.width).toBeCloseTo(30, 0);
    expect(box.height).toBeCloseTo(30, 0);
    expect((await look(add)).edge).toBe((await look(chip)).edge);
    expect((await look(add)).fill).toBe("rgba(0, 0, 0, 0)");
    expect(
      await add.locator("svg").evaluate((el) => getComputedStyle(el).color),
    ).toBe((await look(chip)).color);
  });
}
