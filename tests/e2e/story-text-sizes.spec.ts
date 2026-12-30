import { expect, test, type Locator } from "@playwright/test";
import kit from "../../messages/en/pages/kit.json";
import terms from "../../messages/en/pages/terms.json";

const STORIES = [
  {
    slug: "boulder-county-street-medics",
    card: "Boulder County Street Medics",
  },
  { slug: "food-not-bombs", card: "Boulder Food Not Bombs" },
  { slug: "mutual-aid-colorado", card: "Mutual Aid Colorado" },
];

/** The kit, privacy and terms can be switched off. */
const DOCUMENTS = ["/kit", "/privacy", "/terms", "/cookies", "/site-map"];

const type = (locator: Locator) =>
  locator.evaluate((element) => {
    const { fontSize, lineHeight, fontWeight } = getComputedStyle(element);
    return `${parseFloat(fontSize)}/${parseFloat(lineHeight)} ${fontWeight}`;
  });

for (const width of [640, 768, 1024, 1280]) {
  test(`the cards on Templates are as high as the longest in their row at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/templates");
    const cards = page.locator('main a[href*="/review-template/"]');
    await expect(cards).toHaveCount(13);
    const boxes = await cards.evaluateAll((links) =>
      links.map((link) => {
        const { top, bottom } = link.getBoundingClientRect();
        const words = [...link.querySelectorAll("p")].at(-1)!;
        return {
          top,
          bottom,
          under: bottom - words.getBoundingClientRect().bottom,
        };
      }),
    );
    for (let i = 0; i < boxes.length; i += 2) {
      const row = boxes.slice(i, i + 2);
      expect.soft(new Set(row.map((card) => card.top)).size).toBe(1);
      expect.soft(new Set(row.map((card) => card.bottom)).size).toBe(1);
      // The longest text ends one card padding above the edge.
      expect
        .soft(Math.min(...row.map((card) => card.under)), `row ${i / 2 + 1}`)
        .toBeCloseTo(width < 1024 ? 16 : 24, 0);
    }
  });
}

for (const width of [390, 768, 1024, 1280, 1440]) {
  const title = width < 640 ? "28/36 700" : "36/44 700";

  test(`the stories share one set of text sizes at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const { slug, card } of STORIES) {
      await page.goto(`/use-cases/${slug}`);
      const banner = page.locator(
        'section[aria-labelledby="content-banner-title"]',
      );
      const heading = banner.getByRole("heading", { level: 1 });
      expect.soft(await type(heading), slug).toBe(title);
      expect
        .soft(await type(heading.locator("xpath=following::p[1]")), slug)
        .toBe("16/24 400");

      const name = banner.getByText(card, { exact: true });
      expect
        .soft(await type(name), slug)
        .toBe(width < 1024 ? "20/28 700" : "28/36 700");
      expect
        .soft(await type(name.locator("xpath=following::p[1]")), slug)
        .toBe(width < 1024 ? "14/20 400" : "16/24 400");

      const story = page.locator(".use-case-body");
      expect
        .soft(await type(story.locator("p").first()), slug)
        .toBe("16/24 400");
      const text = (await story.boundingBox())!;
      expect.soft(text.width, slug).toBeCloseTo(width < 640 ? 350 : 560, 0);

      const ask = page.getByRole("heading", { name: "Still have questions?" });
      expect.soft(await type(ask), slug).toBe(title);
      expect
        .soft(await type(ask.locator("xpath=following::p[1]")), slug)
        .toBe("16/24 400");

      if (width >= 1280) {
        const button = await page
          .locator(`main a[href="/use-cases/${slug}/rule"]`)
          .last()
          .boundingBox();
        expect.soft(button!.x, slug).toBeCloseTo(text.x, 0);
      }
    }
  });

  test(`the closed template cards share one set of text sizes at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/templates"]) {
      await page.goto(path);
      const card = page.getByRole("link", { name: /Consensus/ }).first();
      expect
        .soft(await type(card.getByText("Consensus", { exact: true })), path)
        .toBe("20/28 700");
      const words = card.getByText("Members decide big questions together.");
      expect
        .soft(await type(words), path)
        .toBe(width < 1024 ? "14/20 400" : "16/24 400");
      const top =
        (await words.boundingBox())!.y - (await card.boundingBox())!.y;
      // From the card's edge: space, logo, space, line, space.
      expect
        .soft(top, path)
        .toBeCloseTo(width < 1024 ? 16 * 3 + 62 + 1 : 24 * 3 + 106 + 1, 0);
    }
  });

  test(`the document pages share one set of text sizes at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of DOCUMENTS) {
      const response = await page.goto(path);
      if (response?.status() === 404) continue;
      const main = page.getByRole("main");
      const heading = main.getByRole("heading", { level: 1 });
      expect.soft(await type(heading), path).toBe(title);
      expect
        .soft(await type(heading.locator("xpath=following::p[1]")), path)
        .toBe("16/24 400");
      const sections = main.locator("h2");
      // The terms have no sections until counsel's text is in.
      if (path === "/terms" && terms.sections.length === 0) {
        await expect.soft(sections, path).toHaveCount(0);
      } else {
        expect.soft(await type(sections.first()), path).toBe("20/28 700");
      }
      // The site map has links where the others have paragraphs.
      expect
        .soft(await type(main.locator("article p, li a").first()), path)
        .toBe("16/24 400");
      if (path !== "/site-map") {
        const text = await main.locator("article p").first().boundingBox();
        expect
          .soft(text!.width, path)
          .toBeCloseTo(width < 640 ? width - 40 : 560, 0);
      }
    }
  });
}

/** Where the column of a document page starts, and how wide it is. */
const COLUMNS: Record<number, [number, number]> = {
  390: [20, 350],
  640: [32, 576],
  768: [96, 576],
  900: [162, 576],
  1023: [223.5, 576],
  1024: [140.67, 742.67],
  1280: [260, 760],
  1440: [286.7, 866.7],
};
for (const [width, [x, wide]] of Object.entries(COLUMNS)) {
  test(`the document pages keep their column at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width: Number(width), height: 900 });
    for (const path of DOCUMENTS.filter((path) => path !== "/site-map")) {
      const response = await page.goto(path);
      if (response?.status() === 404) continue;
      const main = page.getByRole("main");
      const text = await main.locator("article p").first().boundingBox();
      expect.soft(text!.x, path).toBeCloseTo(x, 0);
      if (path !== "/kit") continue;
      const card = await main
        .getByText(kit.closing.text, { exact: true })
        .locator("xpath=..")
        .boundingBox();
      expect.soft(card!.x, "the closing card").toBeCloseTo(x, 0);
      expect.soft(card!.width, "the closing card").toBeCloseTo(wide, 0);
    }
  });
}
