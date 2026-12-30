import { test, expect, type Locator, type Page } from "@playwright/test";
import hero from "../../messages/en/components/heroBanner.json";
import home from "../../messages/en/pages/home.json";

for (const width of [390, 640, 1024, 1280]) {
  test(`the team's Rule on Home has its parts as drawn at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const name = page.getByRole("article").getByText("Values", { exact: true });
    const [size, line, weight] =
      width < 640 ? ["16px", "20px", "500"] : ["20px", "28px", "700"];
    await expect(name).toHaveCSS("font-size", size);
    await expect(name).toHaveCSS("line-height", line);
    await expect(name).toHaveCSS("font-weight", weight);
    const toNext = await name.evaluate((el) => {
      const part = el.parentElement!;
      return (
        part.nextElementSibling!.getBoundingClientRect().top -
        part.getBoundingClientRect().bottom
      );
    });
    expect(toNext).toBeCloseTo(32, 0);
  });
}

type Sizes = {
  /** Beside the panel, and between its side and the words. */
  edge: number;
  side: number;
  /** Missing where the text is centered beside the Rule card. */
  above?: number;
  aboveCard?: number;
  below: number;
  toText: number;
  toButtons: number;
  /** Text size, line height, shape, and the space between words and shape. */
  headline: [number, number, number, number];
  drawing: number;
};
const PHONE: Sizes = {
  edge: 8,
  side: 12,
  above: 24,
  toText: 12,
  toButtons: 20,
  below: 12,
  headline: [32, 36, 21, 6],
  drawing: 15,
};
const NARROW: Sizes = { ...PHONE, headline: [28, 32, 18, 6] };
const LARGE_PHONE: Sizes = {
  ...PHONE,
  edge: 10,
  side: 10,
  below: 16,
  headline: [52, 56, 35, 6],
};
const TABLET: Sizes = {
  edge: 16,
  side: 16,
  above: 48,
  toText: 16,
  toButtons: 24,
  below: 48,
  headline: [44, 48, 30, 8],
  drawing: 249,
};
const DESKTOP: Sizes = {
  edge: 24,
  side: 40,
  aboveCard: 48,
  toText: 16,
  toButtons: 24,
  below: 48,
  headline: [44, 52, 33, 8],
  drawing: 120,
};
const LARGE_DESKTOP: Sizes = { ...DESKTOP, headline: [52, 56, 33, 8] };
const WIDE: Sizes = {
  edge: 24,
  side: 40,
  aboveCard: 96,
  toText: 20,
  toButtons: 32,
  below: 96,
  headline: [64, 72, 42, 12],
  drawing: 15,
};
const HERO: ({ width: number } & Sizes)[] = [
  { width: 320, ...NARROW },
  { width: 359, ...NARROW },
  { width: 360, ...PHONE },
  { width: 390, ...PHONE },
  { width: 430, ...PHONE, edge: 10 },
  { width: 559, ...PHONE, edge: 10 },
  { width: 560, ...LARGE_PHONE },
  { width: 639, ...LARGE_PHONE },
  { width: 640, ...TABLET },
  { width: 768, ...TABLET },
  { width: 1023, ...TABLET },
  { width: 1024, ...DESKTOP },
  { width: 1280, ...LARGE_DESKTOP },
  { width: 1439, ...LARGE_DESKTOP },
  { width: 1440, ...WIDE },
  { width: 1920, ...WIDE },
];
const WIDEST = 1440;

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error("Not on the page");
  const { x, y, width, height } = box;
  return { x, y, width, height, right: x + width, bottom: y + height };
}

function partsOf(page: Page) {
  const panel = page
    .getByRole("main")
    .locator('[data-figma-node="18477-15473"] .section-tint');
  const heading = panel.getByRole("heading", { level: 1 });
  return {
    panel,
    heading,
    firstLine: heading.locator("> span").first(),
    secondLine: heading.locator("> span").last(),
    shape: heading.locator("img"),
    drawing: panel.locator(":scope > svg"),
    text: panel.getByText(home.heroBanner.description, { exact: true }),
    create: panel.getByRole("link", { name: hero.createRuleCta, exact: true }),
    talk: panel.getByRole("link", { name: hero.facilitatorCta, exact: true }),
    card: panel.getByRole("article"),
  };
}

/** Words of the hero that reach past its panel, where they are cut off. */
const cutWords = (panel: Locator) =>
  panel.evaluate((node) => {
    const edge = node.getBoundingClientRect();
    const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const cut: string[] = [];
    while (texts.nextNode()) {
      const text = document.createRange();
      text.selectNodeContents(texts.currentNode);
      for (const box of text.getClientRects()) {
        if (box.width < 2) continue;
        if (
          box.left < edge.left ||
          box.right > edge.right ||
          box.top < edge.top ||
          box.bottom > edge.bottom
        )
          cut.push(texts.currentNode.textContent ?? "");
      }
    }
    return cut;
  });

for (const { width, ...sizes } of HERO) {
  test.describe(`Home's hero at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test.beforeEach(async ({ page }) => {
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
    });

    const near = (found: number, wanted: number, what: string) =>
      expect
        .soft(Math.abs(found - wanted), `${what} at ${found}, not ${wanted}`)
        .toBeLessThanOrEqual(0.5);

    test("keeps its gaps and sizes, with one size of button", async ({
      page,
    }) => {
      const { edge, side, above, aboveCard, below, toText, toButtons } = sizes;
      const parts = partsOf(page);
      const panel = await boxOf(parts.panel);
      const heading = await boxOf(parts.heading);
      const text = await boxOf(parts.text);
      const create = await boxOf(parts.create);
      const talk = await boxOf(parts.talk);
      const card = await boxOf(parts.card);

      const left = (width - Math.min(width, WIDEST)) / 2 + edge;
      near(panel.x, left, "left edge of the panel");
      near(width - panel.right, left, "right edge of the panel");
      const tab = await boxOf(
        page.getByRole("banner").locator("[data-top=logo] > [aria-hidden]"),
      );
      near(tab.x, left, "left edge of the tab");

      near(text.y - heading.bottom, toText, "headline to description");
      near(create.y - text.bottom, toButtons, "description to buttons");
      expect(text.width).toBeLessThanOrEqual(560);
      near(heading.x - panel.x, side, "beside the headline");
      near(panel.right - card.right, side, "beside the card");
      if (above) near(heading.y - panel.y, above, "above the headline");
      else {
        near(
          (heading.y + talk.bottom) / 2,
          (card.y + card.bottom) / 2,
          "middle of the text beside the card",
        );
      }
      if (aboveCard) near(card.y - panel.y, aboveCard, "above the card");
      near(panel.bottom - card.bottom, below, "under the card");
      near(
        (await boxOf(parts.drawing)).y - panel.y,
        sizes.drawing,
        "start of the drawing",
      );

      const first = await boxOf(parts.firstLine);
      const second = await boxOf(parts.secondLine);
      near(second.y - first.bottom, 0, "space between the headline's lines");
      const [size, line, shapeSize, toShape] = sizes.headline;
      await expect(parts.heading).toHaveCSS("font-size", `${size}px`);
      await expect(parts.heading).toHaveCSS("line-height", `${line}px`);
      near(heading.height, 2 * line, "height of the headline");
      const shape = await boxOf(parts.shape);
      near(shape.width, shapeSize, "width of the shape");
      near(shape.height, shapeSize, "height of the shape");
      const words = await parts.firstLine.evaluate((node) => {
        const text = document.createRange();
        text.selectNodeContents(node.firstChild!);
        return text.getBoundingClientRect().right;
      });
      near(shape.x - words, toShape, "space between the words and the shape");
      expect(shape.right).toBeLessThanOrEqual(panel.right);

      for (const button of [parts.create, parts.talk]) {
        near((await boxOf(button)).height, 44, "height of a button");
        await expect(button).toHaveCSS("font-size", "16px");
      }
      if (width === 320) {
        near(talk.x, create.x, "start of the second button");
        near(talk.y - create.bottom, 12, "space between the buttons");
      } else {
        near(talk.y, create.y, "top of the second button");
        near(talk.x - create.right, 12, "space between the buttons");
      }

      expect(await cutWords(parts.panel)).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });

    test("has room for words at twice their size", async ({ page }) => {
      const parts = partsOf(page);
      await parts.panel.evaluate((panel) => {
        // The sizes are in px, so a larger root size alone changes nothing.
        const sizes = [...panel.querySelectorAll<HTMLElement>("*")].map(
          (element) => {
            const { fontSize, lineHeight } = getComputedStyle(element);
            return { element, fontSize, lineHeight };
          },
        );
        for (const { element, fontSize, lineHeight } of sizes) {
          element.style.fontSize = `calc(${fontSize} * 2)`;
          if (lineHeight !== "normal")
            element.style.lineHeight = `calc(${lineHeight} * 2)`;
        }
      });
      const boxes = [];
      for (const name of [
        "firstLine",
        "secondLine",
        "text",
        "create",
        "talk",
        "card",
      ] as const) {
        boxes.push({ name, ...(await boxOf(parts[name])) });
      }
      for (const [at, box] of boxes.entries()) {
        for (const next of boxes.slice(at + 1)) {
          const apart = box.right <= next.x + 0.5 || box.bottom <= next.y + 0.5;
          expect.soft(apart, `${box.name} and ${next.name}`).toBe(true);
        }
      }
      expect(await cutWords(parts.panel)).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });
  });
}
