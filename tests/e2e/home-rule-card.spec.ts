import { test, expect, type Locator, type Page } from "@playwright/test";
import hero from "../../messages/en/components/heroBanner.json";
import home from "../../messages/en/pages/home.json";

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

/** `above` is missing where the text is centered beside the Rule card. */
const PHONE = { edge: 8, above: 24, toText: 12, toButtons: 20, below: 12 };
const TABLET = { edge: 16, above: 48, toText: 16, toButtons: 24, below: 48 };
const DESKTOP = { edge: 24, toText: 16, toButtons: 24 };
const WIDE = { edge: 24, toText: 20, toButtons: 32 };
const HERO: {
  width: number;
  edge: number;
  above?: number;
  toText: number;
  toButtons: number;
  below?: number;
}[] = [
  { width: 320, ...PHONE },
  { width: 360, ...PHONE },
  { width: 390, ...PHONE },
  { width: 430, ...PHONE, edge: 10 },
  { width: 639, ...PHONE, edge: 10 },
  { width: 640, ...TABLET },
  { width: 768, ...TABLET },
  { width: 1024, ...DESKTOP },
  { width: 1280, ...DESKTOP },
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

for (const { width, edge, above, toText, toButtons, below } of HERO) {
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

    test("keeps its gaps and one size of button", async ({ page }) => {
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
      if (above) near(heading.y - panel.y, above, "above the headline");
      else {
        near(
          (heading.y + talk.bottom) / 2,
          (card.y + card.bottom) / 2,
          "middle of the text beside the card",
        );
      }
      if (below) near(panel.bottom - card.bottom, below, "under the card");

      const first = await boxOf(parts.firstLine);
      const second = await boxOf(parts.secondLine);
      near(second.y - first.bottom, 0, "space between the headline's lines");
      const lineHeight = await parts.heading.evaluate((node) =>
        parseFloat(getComputedStyle(node).lineHeight),
      );
      near(heading.height, 2 * lineHeight, "height of the headline");
      if (width < 360) {
        await expect(parts.heading).toHaveCSS("font-size", "28px");
        expect(lineHeight).toBe(32);
        near((await boxOf(parts.shape)).width, 18, "width of the shape");
      }
      const shape = await boxOf(parts.shape);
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
