import { expect, test, type Locator, type Page } from "@playwright/test";
import { templateChipsForSlug } from "../../lib/create/templatePath";
import { missingPartsCases, OWN_CARD } from "../fixtures/missingPartsCases";
import { baseline, recordPaintedTops } from "./helpers";

/**
 * The four card decks at each window size, on their own path and on a
 * template. Needs no database: the draft is in the browser.
 */
const DECKS = [
  { step: "communication-methods", name: "All communication agreements" },
  { step: "membership-methods", name: "All membership agreements" },
  { step: "decision-approaches", name: "All decision agreements" },
  { step: "conflict-management", name: "All conflict agreements" },
] as const;
type Deck = (typeof DECKS)[number];
const DECIDE = DECKS.filter(({ step }) => step === "decision-approaches");
const THREE_DECKS = DECKS.filter(({ step }) => step !== "decision-approaches");

const WINDOWS = [
  { width: 390, height: 844, gap: 24 },
  { width: 768, height: 1024, gap: 32 },
  { width: 1024, height: 768, gap: 48 },
  { width: 1280, height: 800, gap: 48 },
];

const PATHS = [
  { path: "their own path", draft: null },
  {
    path: "a template",
    draft: {
      title: "Tern Street Tool Library",
      pendingTemplateAction: { slug: "consensus", mode: "customize" },
    },
  },
];

const templateChips = templateChipsForSlug("consensus")!;

/**
 * Opens a step on a draft of its own. The draft is written from a page with no
 * scripts, since an open step can store the one it read back over it.
 */
async function openWithDraft(page: Page, step: string, draft: object) {
  await page.goto("/robots.txt");
  await page.evaluate(
    (stored) => localStorage.setItem("create-flow-anonymous", stored),
    JSON.stringify(draft),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
}

async function openDeck(page: Page, { step }: Deck, draft: object | null) {
  await page.addInitScript(
    (stored) => {
      if (stored && !localStorage.getItem("create-flow-anonymous")) {
        localStorage.setItem("create-flow-anonymous", stored);
      }
    },
    draft && JSON.stringify(draft),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
  await expect(page.locator("[data-card-id]").first()).toBeVisible();
}

async function seeAll(page: Page) {
  await page.getByRole("button", { name: /^See all/ }).click();
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toBeVisible();
}

const readDeck = (page: Page) =>
  page.evaluate(() => {
    const heading = document.querySelector("main h1")!;
    const list = document.querySelector('[data-figma-node="19750:19149"]')!;
    const measure = (tile: Element) => {
      const { top, height } = tile.getBoundingClientRect();
      const words = document.createRange();
      const block = tile.matches("button")
        ? [...tile.children]
        : [tile.querySelector("[data-card-id]")!];
      words.setStartBefore(block[0]!);
      words.setEndAfter(block.at(-1)!);
      return {
        height: Math.round(height),
        aboveWords: Math.round(words.getBoundingClientRect().top - top),
      };
    };
    const lines = new Map<number, number>();
    const text = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = text.nextNode(); node; node = text.nextNode()) {
      for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const y = Math.round(range.getBoundingClientRect().top);
        lines.set(y, (lines.get(y) ?? 0) + 1);
      }
    }
    return {
      gap:
        list.getBoundingClientRect().top -
        heading.getBoundingClientRect().bottom,
      beside:
        list.getBoundingClientRect().left >
        heading.getBoundingClientRect().right,
      underTitle: heading.nextElementSibling?.textContent ?? "",
      wordsPerLine: [...lines.values()],
      tiles: [...list.querySelectorAll(".grid > *")].map(measure),
      sideways:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });

function expectDeck(
  deck: Awaited<ReturnType<typeof readDeck>>,
  gap: number,
  isBeside = false,
) {
  if (isBeside) {
    expect(deck.beside).toBe(true);
  } else {
    expect(deck.gap).toBeCloseTo(gap, 0);
  }
  expect(deck.underTitle).toBe("");
  if (deck.wordsPerLine.length > 1) {
    expect(Math.min(...deck.wordsPerLine)).toBeGreaterThan(1);
  }
  expect(new Set(deck.tiles.map(({ height }) => height)).size).toBe(1);
  for (const tile of deck.tiles) expect(tile.aboveWords).toBe(16);
  expect(deck.sideways).toBe(0);
}

for (const { gap, ...viewport } of WINDOWS) {
  for (const { path, draft } of PATHS) {
    test.describe(`${viewport.width} by ${viewport.height}, ${path}`, () => {
      test.use({ viewport });

      for (const deck of DECKS) {
        test(`${deck.step} has only its title above the agreements`, async ({
          page,
        }) => {
          await openDeck(page, deck, draft);
          // Decisions has its title beside the agreements until See all.
          const isBeside = deck === DECKS[2] && viewport.width >= 1024;
          expectDeck(await readDeck(page), gap, isBeside);
          await seeAll(page);
          expectDeck(await readDeck(page), gap);
        });
      }
    });
  }
}

/** Doubles the text and leaves everything else its size. */
const doubleText = (page: Page, inside: string) =>
  page.evaluate((selector) => {
    const all = [...document.querySelectorAll<HTMLElement>(`${selector} *`)];
    const sizes = all.map((element) => {
      const { fontSize, lineHeight } = getComputedStyle(element);
      return [parseFloat(fontSize), parseFloat(lineHeight)];
    });
    all.forEach((element, index) => {
      element.style.fontSize = `${sizes[index]![0]! * 2}px`;
      element.style.lineHeight = `${sizes[index]![1]! * 2}px`;
    });
  }, inside);

/** The cards of a deck and its tile for writing your own. */
const readTiles = (page: Page) =>
  page.evaluate(() => {
    const type = (element: Element) => {
      const { fontSize, lineHeight, fontWeight } = getComputedStyle(element);
      return [fontSize, lineHeight, fontWeight].join(" ");
    };
    const grid = document.querySelector(
      '[data-figma-node="19750:19149"] .grid',
    )!;
    const all = [...grid.children].map((tile) => {
      const isOwn = tile.matches("button");
      const [name, sentence] = [
        ...(isOwn ? tile : tile.querySelector("[data-card-id]")!).children,
      ];
      const box = tile.getBoundingClientRect();
      const style = getComputedStyle(tile);
      const inside = (side: "Top" | "Right" | "Bottom" | "Left") =>
        parseFloat(style[`padding${side}`]) +
        parseFloat(style[`border${side}Width`]);
      const nameBox = name!.getBoundingClientRect();
      return {
        isOwn,
        top: box.top,
        left: box.left,
        bottom: box.bottom,
        look: {
          height: Math.round(box.height * 10) / 10,
          padding: [
            inside("Top"),
            inside("Right"),
            inside("Bottom"),
            inside("Left"),
          ],
          words: [nameBox.top - box.top, nameBox.left - box.left].map(
            Math.round,
          ),
          gap: Math.round(
            sentence!.getBoundingClientRect().top - nameBox.bottom,
          ),
          name: type(name!.firstElementChild!),
          sentence: type(sentence!),
          runsOver: tile.scrollHeight > tile.clientHeight,
        },
      };
    });
    const own = all.find(({ isOwn }) => isOwn)!;
    const above = all.filter(
      ({ bottom, left }) => bottom < own.top && left === own.left,
    );
    return {
      own: own.look,
      cards: all.filter(({ isOwn }) => !isOwn).map(({ look }) => look),
      spaceAbove: own.top - Math.max(...above.map(({ bottom }) => bottom)),
    };
  });

for (const { size, ...viewport } of [
  { width: 390, height: 844, size: 100 },
  { width: 1024, height: 768, size: 100 },
  { width: 1280, height: 800, size: 100 },
  { width: 390, height: 844, size: 200 },
  { width: 1024, height: 768, size: 200 },
  { width: 1280, height: 800, size: 200 },
]) {
  test.describe(`writing your own at ${viewport.width}, text at ${size} percent`, () => {
    test.use({ viewport });

    for (const { path, draft } of PATHS) {
      for (const deck of DECKS) {
        test(`${deck.step} on ${path} has a tile like its cards`, async ({
          page,
        }) => {
          await openDeck(page, deck, draft);
          await seeAll(page);
          if (size === 200) await doubleText(page, "main");
          const { own, cards, spaceAbove } = await readTiles(page);
          expect(own.gap).toBe(6);
          expect(own.padding).toEqual([16, 16, 16, 16]);
          expect(own.runsOver).toBe(false);
          for (const card of cards) expect(card).toEqual(own);
          expect(spaceAbove).toBeCloseTo(12, 0);
        });
      }
    }
  });
}

/** Without answers no agreement is recommended, and none has the tag. */
const ANSWERS = {
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedMaturityIds: ["growthStage"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
};

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test.describe(`inside an agreement at ${viewport.width}`, () => {
    test.use({ viewport });

    for (const deck of DECKS) {
      test(`${deck.step} has its tag and sentence where they are drawn`, async ({
        page,
      }) => {
        const readCards = () =>
          page.locator("[data-card-id]").evaluateAll((cards) =>
            cards.map((card) => {
              const [name, sentence] = [...card.children].map((part) =>
                part.getBoundingClientRect(),
              );
              const tag = [...card.querySelectorAll("span")]
                .filter((part) => part.textContent === "RECOMMENDED")
                .at(-1);
              return {
                tag: tag
                  ? Math.round(tag.getBoundingClientRect().top - name!.top)
                  : null,
                sentence: Math.round(sentence!.top - name!.top),
                width: sentence!.width,
                tile: card.parentElement!.getBoundingClientRect().height,
              };
            }),
          );
        await openDeck(page, deck, ANSWERS);
        const isRow = deck === DECKS[2] && viewport.width === 1280;
        const closed = await readCards();
        expect(closed.map(({ tag }) => tag)).toContain(4);
        for (const card of closed) {
          expect([null, 4]).toContain(card.tag);
          if (isRow) {
            expect(card.sentence).toBe(30);
            expect(card.width).toBeCloseTo(490, 0);
          }
        }

        await seeAll(page);
        const all = await readCards();
        expect(all.map(({ tag }) => tag)).toContain(4);
        for (const card of all) {
          expect([null, 4]).toContain(card.tag);
          if (viewport.width === 1280) {
            expect(card.tile).toBeGreaterThanOrEqual(138);
          }
        }
      });
    }
  });
}

/** Where the title starts on the screen, and the spaces under it. */
const readPlace = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector("[data-create-flow-main]")!;
    const title = document.querySelector("main h1")!.getBoundingClientRect();
    const deck = document
      .querySelector('[data-figma-node="19750:19149"]')!
      .getBoundingClientRect();
    const { bottom } = main.getBoundingClientRect();
    return {
      title: title.top,
      gap: deck.top - title.bottom,
      below: bottom - deck.bottom,
      scrolls: main.scrollHeight > main.clientHeight,
    };
  });

const scrollStep = (page: Page, top: number) =>
  page
    .locator("[data-create-flow-main]")
    .evaluate((main, to) => main.scrollTo(0, to), top);

/** Where the title starts, and where it starts once every agreement shows. */
const titleTop = (width: number) =>
  width < 640 ? 93 : width < 1024 ? 208 : 183;
const titleTopOfAll = (width: number) => (width < 640 ? 93 : 115);
const titleGap = (width: number) => (width < 640 ? 24 : width < 1024 ? 32 : 48);

/** Where every agreement and the title are. */
const readCorners = (page: Page) =>
  page
    .locator("main h1, [data-card-id], footer button, [role=progressbar]")
    .evaluateAll((parts) =>
      parts.map((part) => {
        const { left, top } = part.getBoundingClientRect();
        return { left, top };
      }),
    );

for (const viewport of [
  { width: 390, height: 844 },
  { width: 639, height: 900 },
  { width: 640, height: 1400 },
  { width: 768, height: 1024 },
  { width: 768, height: 1400 },
  { width: 1023, height: 900 },
  { width: 1024, height: 700 },
  { width: 1280, height: 800 },
  { width: 1440, height: 1200 },
]) {
  test.describe(`title and agreements at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });
    const gap = titleGap(viewport.width);

    for (const deck of viewport.width < 1024 ? DECKS : THREE_DECKS) {
      test(`${deck.step} starts at its height, and higher with See all`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        const place = await readPlace(page);
        expect(place.title).toBeCloseTo(titleTop(viewport.width), 0);
        expect(place.gap).toBeCloseTo(gap, 0);
        await scrollStep(page, 9999);
        const { below } = await readPlace(page);
        if (place.scrolls) expect(below).toBeCloseTo(24, 0);
        else expect(below).toBeGreaterThanOrEqual(24);

        await seeAll(page);
        const all = await readPlace(page);
        expect(all.title).toBeCloseTo(titleTopOfAll(viewport.width), 0);
        expect(all.gap).toBeCloseTo(gap, 0);
        await expect(
          page.getByRole("button", { name: "Show less" }),
        ).toHaveCount(0);
      });
    }
  });
}

test.describe("before the scripts have run, 768 by 1400", () => {
  test.use({
    viewport: { width: 768, height: 1400 },
    javaScriptEnabled: false,
  });

  for (const deck of DECKS) {
    test(`${deck.step} is already in its place`, async ({ page }) => {
      await page.goto(`/create/${deck.step}`);
      const place = await readPlace(page);
      expect(place.title).toBeCloseTo(titleTop(768), 0);
      expect(place.gap).toBeCloseTo(titleGap(768), 0);
    });
  }
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 639, height: 900 },
  { width: 640, height: 1400 },
  { width: 768, height: 1024 },
  { width: 1023, height: 1400 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
]) {
  test.describe(`text at 200 percent, ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of viewport.width < 1024 ? DECKS : THREE_DECKS) {
      test(`${deck.step} starts at the same height`, async ({ page }) => {
        await openDeck(page, deck, null);
        await doubleText(page, "body");
        const { title, gap } = await readPlace(page);
        expect(title).toBeCloseTo(titleTop(viewport.width), 0);
        expect(gap).toBeCloseTo(titleGap(viewport.width), 0);
      });
    }
  });
}

for (const viewport of [
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 1200 },
]) {
  test.describe(`Decisions at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    test("keeps its title still while the agreements scroll", async ({
      page,
    }) => {
      await openDeck(page, DECKS[2], null);
      const expectTitleAt = async (top: number) =>
        expect((await readPlace(page)).title).toBeCloseTo(top, 0);
      await expectTitleAt(183);

      const list = page.locator("[data-create-flow-keep-place-scroll]");
      const [scrolled, room] = await list.evaluate((element) => {
        element.scrollTo(0, 100);
        return [element.scrollTop, element.scrollHeight - element.clientHeight];
      });
      expect(scrolled).toBe(Math.min(100, room));
      await expectTitleAt(183);
    });

    test("See all puts its title above two columns, and the page scrolls", async ({
      page,
    }) => {
      await openDeck(page, DECKS[2], null);
      await page
        .locator("[data-create-flow-keep-place-scroll]")
        .evaluate((element) => element.scrollTo(0, 100));
      await seeAll(page);
      await expect(
        page.getByRole("button", { name: "Search", exact: true }),
      ).toBeFocused();
      const { title, gap, scrolls } = await readPlace(page);
      expect(title).toBeCloseTo(115, 0);
      expect(gap).toBeCloseTo(48, 0);
      expect(scrolls).toBe(true);
      expect(
        await page
          .locator("main h1")
          .evaluate((el) => getComputedStyle(el).textAlign),
      ).toBe("center");
      const row = (await page
        .locator('[data-figma-node="27622:415884"]')
        .boundingBox())!;
      const lefts = await page
        .locator("[data-card-id]")
        .evaluateAll((cards) =>
          cards.slice(0, 4).map((card) => card.getBoundingClientRect().left),
        );
      // The words start 16 in from their tile, with 12 between the tiles.
      const middle = viewport.width / 2;
      for (const [index, left] of lefts.entries()) {
        expect(left).toBeCloseTo(index % 2 ? middle + 6 + 16 : row.x + 16, 0);
      }
      if (viewport.width === 1280) expect(lefts).toEqual([276, 662, 276, 662]);
      await scrollStep(page, 300);
      expect((await readPlace(page)).title).toBeCloseTo(115 - 300, 0);
    });
  });
}

for (const viewport of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
]) {
  test.describe(`the search row at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of DECKS) {
      test(`${deck.step} keeps it in view while the agreements scroll`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        await seeAll(page);
        await page.locator("[data-card-id]").last().scrollIntoViewIfNeeded();
        const search = page.getByRole("button", {
          name: "Search",
          exact: true,
        });
        await expect(search).toBeInViewport({ ratio: 1 });
        const place = await search.evaluate((button) => {
          const main = document.querySelector("[data-create-flow-main]")!;
          const { top, left, width, height } = button.getBoundingClientRect();
          const onTop = document.elementFromPoint(
            left + width / 2,
            top + height / 2,
          );
          return {
            fromBar: top - main.getBoundingClientRect().top,
            covered: !button.contains(onTop),
          };
        });
        expect(place.fromBar).toBeLessThan(48);
        expect(place.covered).toBe(false);
      });
    }

    test("the gray words fit in the empty field", async ({ page }) => {
      await openDeck(page, DECKS[0], null);
      await seeAll(page);
      await page.getByRole("button", { name: "Search", exact: true }).click();
      const spare = await page.getByRole("searchbox").evaluate((element) => {
        const input = element as HTMLInputElement;
        const { font, letterSpacing, paddingLeft, paddingRight } =
          getComputedStyle(input);
        const words = document.createElement("span");
        words.textContent = input.placeholder;
        words.style.cssText = `position:absolute;white-space:nowrap;font:${font};letter-spacing:${letterSpacing}`;
        document.body.append(words);
        const needed = words.getBoundingClientRect().width;
        words.remove();
        return (
          input.getBoundingClientRect().width -
          parseFloat(paddingLeft) -
          parseFloat(paddingRight) -
          needed
        );
      });
      expect(spare).toBeGreaterThanOrEqual(0);
    });
  });
}

test.describe("a template's deck", () => {
  test.use({ viewport: { width: 1440, height: 1200 } });

  for (const { deck, own } of [
    { deck: DECKS[0], own: templateChips.communication },
    { deck: DECKS[1], own: templateChips.membership },
    { deck: DECKS[2], own: templateChips.decisionApproaches },
    { deck: DECKS[3], own: templateChips.conflictManagement },
  ]) {
    test(`${deck.step} shows only the template's agreements until See all`, async ({
      page,
    }) => {
      await openDeck(page, deck, {
        ...PATHS[1]!.draft,
        selectedCommunicationMethodIds: templateChips.communication,
        selectedMembershipMethodIds: templateChips.membership,
        selectedDecisionApproachIds: templateChips.decisionApproaches,
        selectedConflictManagementIds: templateChips.conflictManagement,
      });
      const cards = page.locator("[data-card-id]");
      const shownIds = () =>
        cards.evaluateAll((all) =>
          all.map((card) => card.getAttribute("data-card-id")),
        );
      await expect(cards).toHaveCount(own.length);
      expect(await shownIds()).toEqual(own);
      for (const card of await cards.all()) {
        await expect(card).toHaveAttribute("aria-pressed", "true");
        await expect(card.getByText("SELECTED", { exact: true })).toBeVisible();
      }
      await expect(
        page.getByRole("button", { name: /^Write your own agreement/ }),
      ).toBeVisible();

      await seeAll(page);
      expect((await shownIds()).slice(0, own.length)).toEqual(own);
      expect(await cards.count()).toBeGreaterThan(own.length);
      const { title, gap } = await readPlace(page);
      expect(title).toBeCloseTo(115, 0);
      expect(gap).toBeCloseTo(48, 0);
    });
  }
});

test.describe("a window too short to keep the footer in view", () => {
  test.use({ viewport: { width: 800, height: 440 } });

  test("starts its title at the same height", async ({ page }) => {
    await openDeck(page, DECKS[0], null);
    const { title, gap } = await readPlace(page);
    expect(title).toBeCloseTo(208, 0);
    expect(gap).toBeCloseTo(32, 0);
  });
});

for (const { decks, ...viewport } of [
  { width: 320, height: 640, decks: DECKS },
  { width: 360, height: 740, decks: DECKS },
  { width: 390, height: 844, decks: DECKS },
  { width: 639, height: 900, decks: DECKS },
  { width: 640, height: 1400, decks: DECKS },
  { width: 768, height: 1024, decks: DECKS },
  { width: 768, height: 1400, decks: DECIDE },
  { width: 1023, height: 1400, decks: DECKS },
  { width: 1024, height: 768, decks: DECKS },
  { width: 1280, height: 800, decks: DECKS },
]) {
  test.describe(`picking at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of decks) {
      test(`${deck.step} moves nothing, nor does taking it out`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        const before = await readCorners(page);
        const paintedTops = await recordPaintedTops(page, "main h1");
        const expectSame = () =>
          expect.poll(() => readCorners(page)).toEqual(before);
        const footer = page.getByRole("contentinfo").getByRole("status");
        await expect(footer).toHaveText("");

        const card = page.locator("[data-card-id]").first();
        await card.click();
        const dialog = page.locator("[role=dialog]:not([data-nextjs-dialog])");
        await dialog
          .getByRole("button", { name: "Add to Rule", exact: true })
          .click();
        await expect(dialog).toHaveCount(0);
        await expect(card).toHaveAttribute("aria-pressed", "true");
        await expect(footer).toContainText("No agreement yet");
        const sentence = (await footer.textContent())!;
        await expectSame();

        await card.click();
        await dialog
          .getByRole("button", { name: "Deselect", exact: true })
          .click();
        const undo = page.getByRole("button", { name: "Undo", exact: true });
        await expect(undo).toBeVisible();
        await expect(footer).toHaveText("");
        await expectSame();

        await undo.click();
        await expect(card).toHaveAttribute("aria-pressed", "true");
        await expect(footer).toHaveText(sentence);
        await expectSame();
        const tops = await paintedTops();
        expect(tops.length).toBeGreaterThan(20);
        expect(tops.filter((top) => Math.abs(top - tops[0]!) > 1)).toEqual([]);
      });
    }
  });
}

for (const [width, height] of [
  [1024, 800],
  [1280, 800],
]) {
  test.describe(`the Undo message at ${width} by ${height}`, () => {
    test.use({ viewport: { width, height } });

    test("adds no scroll bar to Decisions and moves nothing", async ({
      page,
    }) => {
      await openDeck(page, DECKS[2], null);
      const before = await readCorners(page);
      const expectSame = async () => {
        await expect.poll(() => readCorners(page)).toEqual(before);
        expect(
          await page.evaluate(() =>
            [
              document.documentElement,
              document.querySelector("[data-create-flow-main]")!,
            ].map((part) => part.scrollHeight - part.clientHeight),
          ),
        ).toEqual([0, 0]);
      };
      await expectSame();

      const press = (name: string) =>
        page.getByRole("button", { name, exact: true }).click();
      const card = page.locator("[data-card-id]").first();
      await card.click();
      await press("Add to Rule");
      const paintedTops = await recordPaintedTops(page, "main h1");
      await card.click();
      await press("Deselect");
      const message = page.getByText("was removed from your Rule.");
      await expect(message).toBeVisible();
      await expectSame();
      await press("Undo");
      await expect(message).toHaveCount(0);
      await expectSame();
      const tops = await paintedTops();
      expect(tops.length).toBeGreaterThan(20);
      expect(tops.filter((top) => Math.abs(top - tops[0]!) > 1)).toEqual([]);
    });
  });
}

test("the Undo message has only Undo and goes away when the person moves on", async ({
  page,
}) => {
  await openDeck(page, DECKS[0], null);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const cards = page.locator("[data-card-id]");
  const message = page.getByText("was removed from your Rule.");
  for (const card of [cards.nth(0), cards.nth(1)]) {
    await card.click();
    await press("Add to Rule");
  }

  await cards.nth(1).click();
  await press("Deselect");
  await expect(message).toBeVisible();
  await expect(
    page.locator("#create-flow-notices").getByRole("button"),
  ).toHaveText(["Undo"]);
  await cards.nth(2).click();
  await press("Add to Rule");
  await expect(message).toBeVisible();

  await cards.nth(2).click();
  await press("Deselect");
  await expect(message).toHaveCount(1);
  await expect(message).toBeVisible();
  await press("Confirm");
  await expect(page).not.toHaveURL(/communication-methods/);
  await expect(message).toHaveCount(0);
});

test.describe("See all on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const deck of DECKS) {
    // The question on Decisions takes four lines, the others three.
    const place = deck.step === "decision-approaches" ? 345 : 309;
    test(`${deck.step} starts the first agreement's words at ${place}`, async ({
      page,
    }) => {
      await openDeck(page, deck, null);
      await seeAll(page);
      const top = await page
        .locator("[data-card-id]")
        .first()
        .evaluate((card) => {
          const words = document.createRange();
          words.selectNodeContents(
            document.createTreeWalker(card, NodeFilter.SHOW_TEXT).nextNode()!,
          );
          return words.getBoundingClientRect().top;
        });
      expect(top).toBeCloseTo(place, 0);
    });
  }
});

test.describe("Decisions on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("its title starts at the left", async ({ page }) => {
    await openDeck(page, DECKS[2], null);
    const align = () =>
      page.locator("main h1").evaluate((el) => getComputedStyle(el).textAlign);
    expect(await align()).toMatch(/^(left|start)$/);
    await seeAll(page);
    expect(await align()).toMatch(/^(left|start)$/);
  });
});

for (const width of [320, 375, 390, 430, 768, 1024, 1280]) {
  test.describe(`the row above the agreements at ${width}`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const deck of DECKS) {
      test(`${deck.step} keeps it on one line`, async ({ page }) => {
        await openDeck(page, deck, null);
        await seeAll(page);
        const row = page.locator('[data-figma-node="27622:415884"]');
        const parts = await row.evaluate((el) => {
          const words = document.createRange();
          return [el.querySelector("h2")!, ...el.querySelectorAll("button")]
            .map((part) => {
              words.selectNodeContents(part);
              const { left, right } = part.getBoundingClientRect();
              return {
                height: words.getBoundingClientRect().height,
                name: part.textContent,
                left,
                right,
              };
            })
            .concat({
              height: 0,
              name: "end",
              left: el.getBoundingClientRect().right + 8,
              right: 0,
            });
        });
        expect(parts.map(({ name }) => name).slice(1, 3)).toEqual([
          "Search",
          "Write one",
        ]);
        for (const [index, part] of parts.slice(0, -1).entries()) {
          expect(part.height).toBeLessThan(24);
          expect(part.right).toBeLessThanOrEqual(parts[index + 1]!.left + 0.5);
        }
      });
    }
  });
}

for (const { step, names } of [
  { step: "communication-methods", names: ["Search", "Write one"] },
  { step: "core-values", names: ["Search", "Write a value"] },
]) {
  test(`the icons above the ${step} cards match`, async ({ page }) => {
    await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
    if (step !== "core-values") await seeAll(page);
    const parts = await Promise.all(
      names.map((name) =>
        page.getByRole("button", { name, exact: true }).evaluate((button) => {
          const icon = button.querySelector("svg")!;
          const box = icon.getBoundingClientRect();
          const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
          const words = document.createRange();
          words.selectNodeContents(text.nextNode()!);
          // The icons are filled shapes, so the first line crossed at this
          // height is measured, in the 24 the icon is drawn on.
          const shape = icon.querySelector("path")!;
          const point = icon.createSVGPoint();
          point.y = 9.5;
          let line = 0;
          for (point.x = 0; point.x < 24; point.x += 0.05) {
            if (shape.isPointInFill(point)) line += 0.05;
            else if (line) break;
          }
          return {
            size: [box.width, box.height],
            line: Math.round(line * 10) / 10,
            gap:
              Math.round(
                (words.getBoundingClientRect().left - box.right) * 10,
              ) / 10,
          };
        }),
      ),
    );
    expect(parts).toEqual([
      { size: [14, 14], line: 1.5, gap: 6 },
      { size: [14, 14], line: 1.5, gap: 5 },
    ]);
  });
}

test("Write one opens an agreement of the community's own and gives focus back", async ({
  page,
}) => {
  await openDeck(page, DECKS[0], null);
  await seeAll(page);
  const write = page.getByRole("button", { name: "Write one", exact: true });
  await write.click();
  const dialog = page.locator("[role=dialog]:not([data-nextjs-dialog])");
  await expect(
    dialog.getByRole("heading", { name: "Your own agreement" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(write).toBeFocused();
});

/** The top bar's lower edge, the search row and the agreements, on screen. */
const readSearch = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { top, bottom };
    };
    return {
      bar: box(document.querySelector("header")!).bottom,
      row: box(document.querySelector('[data-figma-node="27622:415884"]')!),
      cards: [...document.querySelectorAll("[data-card-id]")].map(box),
    };
  });

async function openSearch(page: Page) {
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Write one", exact: true }),
  ).toHaveCount(0);
}

const scrollToCard = (page: Page, index: number) =>
  page
    .locator("[data-card-id]")
    .nth(index)
    .evaluate((card) => card.scrollIntoView({ block: "center" }));

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]) {
  test.describe(`Undo at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of [DECKS[0], ...DECIDE]) {
      test(`${deck.step} brings its agreement back into view, and moves nothing when it is there`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        await seeAll(page);
        const press = (name: string) =>
          page.getByRole("button", { name, exact: true }).click();
        const card = page.locator("[data-card-id]").nth(6);
        const top = async () => (await card.boundingBox())!.y;
        const undo = async () => {
          await press("Undo");
          await expect(card).toHaveAttribute("aria-pressed", "true");
          await expect(card).toBeFocused();
        };
        await card.click();
        await press("Add to Rule");

        await card.click();
        await press("Deselect");
        await scrollToCard(page, 6);
        const before = await top();
        await undo();
        expect(Math.abs((await top()) - before)).toBeLessThan(1);

        const last = (await page.locator("[data-card-id]").count()) - 1;
        for (const away of [last, 0]) {
          await card.click();
          await press("Deselect");
          await scrollToCard(page, away);
          await undo();
          const { row, cards } = await readSearch(page);
          const footer = (await page.getByRole("contentinfo").boundingBox())!;
          expect(cards[6]!.top).toBeGreaterThanOrEqual(row.bottom);
          expect(cards[6]!.bottom).toBeLessThanOrEqual(footer.y);
        }
      });
    }
  });
}

test.describe("opening Search at 1280 by 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const deck of DECKS) {
    test(`${deck.step} moves no agreement`, async ({ page }) => {
      await openDeck(page, deck, null);
      await seeAll(page);
      const before = await readSearch(page);
      await openSearch(page);
      expect((await readSearch(page)).cards).toEqual(before.cards);
    });
  }
});

/** Where the letters typed in a field stand, from the top of the screen. */
const typedBaseline = (field: Locator) =>
  field.evaluate((element) => {
    const input = element as HTMLInputElement;
    const { font, paddingTop, paddingBottom } = getComputedStyle(input);
    const pen = document.createElement("canvas").getContext("2d")!;
    pen.font = font;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
      pen.measureText(input.value);
    const { top, height } = input.getBoundingClientRect();
    const room = height - parseFloat(paddingTop) - parseFloat(paddingBottom);
    return top + parseFloat(paddingTop) + (room + up - down) / 2;
  });

for (const viewport of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 530, height: 900 },
  { width: 639, height: 900 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
]) {
  test.describe(`the words of the search row at ${viewport.width}`, () => {
    test.use({ viewport });

    for (const deck of DECKS) {
      test(`${deck.step} keeps them 16 high, on one line and in place`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        await seeAll(page);
        const row = page.locator('[data-figma-node="27622:415884"]');
        const name = row.getByRole("heading").locator("span:visible");
        const field = page.getByRole("searchbox");
        const box = async (part: Locator) => (await part.boundingBox())!;
        const expectWords = async (part: Locator) => {
          await expect(part).toHaveCSS("font-size", "16px");
          expect((await box(part)).height).toBeLessThan(25);
        };
        await expect(name).toHaveText(
          viewport.width < 530 ? "All agreements" : deck.name,
        );
        await expectWords(name);
        const atRest = await box(name);
        const search = await box(
          page.getByRole("button", { name: "Search", exact: true }),
        );
        expect(search.x).toBeGreaterThanOrEqual(atRest.x + atRest.width);

        await openSearch(page);
        const isBeside = viewport.width >= 640;
        for (const words of ["", "meet", "zzz"]) {
          await field.fill(words);
          const whole = await box(row);
          const pill = await box(field.locator(".."));
          expect(pill.height).toBe(isBeside ? 30 : 44);
          expect(pill.x + pill.width).toBeCloseTo(whole.x + whole.width, 1);
          if (isBeside) {
            const open = await box(name);
            expect([open.x, open.width]).toEqual([atRest.x, atRest.width]);
            expect(pill.x).toBeCloseTo(open.x + open.width + 16, 0);
          } else {
            await expect(row.getByRole("heading")).toBeHidden();
            expect(pill.x).toBeCloseTo(whole.x, 1);
          }
        }
        await expect(row.locator("span[aria-hidden]")).toHaveCount(0);

        await field.fill("meet");
        await expect(field).toHaveCSS("font-size", "16px");
        const count = row.locator("span[aria-hidden]");
        await expect(count).toHaveText(/^\d+ agreements?$/);
        await expectWords(count);
        const line = await baseline(count);
        expect(Math.abs((await typedBaseline(field)) - line)).toBeLessThan(1);
        if (isBeside) {
          expect(Math.abs((await baseline(name)) - line)).toBeLessThan(0.1);
        }
      });
    }
  });
}

for (const viewport of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]) {
  test.describe(`a search with no match at ${viewport.width}`, () => {
    test.use({ viewport });

    for (const { path, draft } of PATHS) {
      for (const deck of DECKS) {
        test(`${deck.step} on ${path} offers to write that agreement`, async ({
          page,
        }) => {
          await openDeck(page, deck, draft);
          await seeAll(page);
          await openSearch(page);
          const field = page.getByRole("searchbox");
          await field.fill("closing up");
          const title = page.getByRole("heading", {
            name: /^No agreement matches/,
          });
          const line = page.getByText(
            "Write your own and start with that name.",
          );
          const write = page.getByRole("button", {
            name: "Write your own agreement",
            exact: true,
          });
          await expect(title).toHaveText("No agreement matches “closing up”");
          await expect(page.locator("[data-card-id]")).toHaveCount(0);
          await expect(
            page.getByRole("status").filter({ hasText: /^No agreement/ }),
          ).toHaveText("No agreement matches “closing up”");

          const read = async () => {
            const [pill, ...parts] = await Promise.all(
              [field.locator(".."), title, line, write].map(
                async (part) => (await part.boundingBox())!,
              ),
            );
            const ends = [pill!, ...parts].map(({ y, height }) => y + height);
            return {
              // The frames leave 25 under the field on a desktop, 24 on a phone.
              gaps: parts.map(({ y }, index) => y - ends[index]!),
              middles: parts.map(({ x, width }) => x + width / 2),
              parts,
            };
          };
          const top = viewport.width < 640 ? 24 : 25;
          const expectPlaces = async (titleHeight: number) => {
            const { gaps, middles, parts } = await read();
            for (const [index, gap] of [top, 8, 24].entries()) {
              expect(Math.abs(gaps[index]! - gap)).toBeLessThanOrEqual(1);
            }
            for (const middle of middles) {
              expect(middle).toBeCloseTo(viewport.width / 2, 0);
            }
            expect(parts[0]!.height).toBeGreaterThanOrEqual(titleHeight);
            expect(parts[0]!.width).toBeLessThanOrEqual(560);
            expect(parts[2]!.height).toBe(38);
            expect(
              await page.evaluate(
                () =>
                  document.documentElement.scrollWidth -
                  document.documentElement.clientWidth,
              ),
            ).toBe(0);
          };
          await expectPlaces(28);

          await write.click();
          const dialog = page.locator(
            "[role=dialog]:not([data-nextjs-dialog])",
          );
          await expect(
            dialog.getByRole("textbox", { name: "Name this agreement" }),
          ).toHaveValue("closing up");
          await page.keyboard.press("Escape");
          await expect(dialog).toHaveCount(0);
          await expect(write).toBeFocused();

          const long = "x".repeat(120);
          await field.fill(long);
          await expect(title).toHaveText(`No agreement matches “${long}”`);
          await expectPlaces(56);

          await field.press("Escape");
          await expect(page.locator("[data-card-id]").first()).toBeVisible();
          await expect(
            page.getByRole("button", { name: "Search", exact: true }),
          ).toBeFocused();
        });
      }
    }
  });
}

test.describe("opening Search on a phone, 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const deck of DECKS) {
    test(`${deck.step} brings the row up under the top bar`, async ({
      page,
    }) => {
      await openDeck(page, deck, null);
      await seeAll(page);
      const before = await readSearch(page);
      expect(before.row.top).toBeGreaterThan(before.bar + 24);
      await openSearch(page);
      await expect
        .poll(async () => {
          const { bar, row } = await readSearch(page);
          return Math.abs(row.top - bar);
        })
        .toBeLessThanOrEqual(1);
      const { row, cards } = await readSearch(page);
      expect(cards).toHaveLength(before.cards.length);
      expect(cards[0]!.top).toBeGreaterThanOrEqual(row.bottom);
      // The phone's keyboard covers the lower half.
      expect(cards[0]!.bottom).toBeLessThan(844 / 2);
    });

    test(`${deck.step} keeps the place halfway down until a letter is typed`, async ({
      page,
    }) => {
      await openDeck(page, deck, null);
      await seeAll(page);
      const atTop = await readSearch(page);
      const gap = atTop.cards[0]!.top - atTop.row.bottom;
      await scrollToCard(page, 20);
      const before = await readSearch(page);
      expect(before.cards[0]!.bottom).toBeLessThan(before.bar);
      const expectSamePlace = async () => {
        const { cards } = await readSearch(page);
        expect(cards).toHaveLength(before.cards.length);
        expect(Math.abs(cards[20]!.top - before.cards[20]!.top)).toBeLessThan(
          1.5,
        );
      };

      await openSearch(page);
      await expectSamePlace();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("searchbox")).toHaveCount(0);
      await expectSamePlace();

      await openSearch(page);
      await page.keyboard.type("e");
      await expect
        .poll(async () => {
          const { row, cards } = await readSearch(page);
          return Math.abs(cards[0]!.top - row.bottom - gap);
        })
        .toBeLessThan(1.5);
      const { bar, row } = await readSearch(page);
      expect(Math.abs(row.top - bar)).toBeLessThan(1.5);
    });
  }
});

const SELECTED = {
  communication: "selectedCommunicationMethodIds",
  membership: "selectedMembershipMethodIds",
  decisionApproaches: "selectedDecisionApproachIds",
  conflictManagement: "selectedConflictManagementIds",
} as const;
const STEP = {
  communication: DECKS[0],
  membership: DECKS[1],
  decisionApproaches: DECKS[2],
  conflictManagement: DECKS[3],
} as const;
const SENTENCES = missingPartsCases();
/** The widest list each deck can show, for a library pick and for its own. */
const LONGEST = Object.keys(STEP).flatMap((deck) =>
  [false, true].map(
    (ownCard) =>
      SENTENCES.filter(
        (one) =>
          one.deck === deck && one.cardIds.includes(OWN_CARD) === ownCard,
      ).sort((a, b) => b.short.length - a.short.length)[0]!,
  ),
);
const draftFor = (cases: (typeof SENTENCES)[number][]) => ({
  title: "Tern Street Tool Library",
  customMethodCardMetaById: {
    [OWN_CARD]: { label: "Tea first", supportText: "We sit down." },
  },
  ...Object.fromEntries(
    cases.map(({ deck, cardIds }) => [SELECTED[deck], cardIds]),
  ),
});

const asRead = (sentence: string) =>
  sentence.replaceAll("\u00a0", " ").replaceAll("\u2060", "");

/** Lines of text in each sentence, and whether any of it is cut off or split. */
const readSentence = (page: Page, sentences: string[] = []) =>
  page.evaluate((all) => {
    const line = document.querySelector("footer [role=status]")!;
    const words = [...line.querySelectorAll("span")].find(
      (span) =>
        span.getClientRects().length > 0 &&
        !span.closest("[aria-hidden]") &&
        span.firstChild instanceof Text,
    )!;
    const [lead, list] = [words.firstChild!, words.lastElementChild!];
    const measure = () => {
      const range = document.createRange();
      const lines = new Set<number>();
      const listLines = new Set<number>();
      const splitWords: string[] = [];
      for (const node of [lead, list.firstChild!]) {
        for (const word of node.textContent!.matchAll(/\S+/g)) {
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const tops = new Set(
            [...range.getClientRects()].map(({ top }) => Math.round(top)),
          );
          for (const top of tops) {
            lines.add(top);
            if (node !== lead) listLines.add(top);
          }
          if (tops.size > 1) splitWords.push(word[0]);
        }
      }
      return {
        text: words.textContent,
        lines: lines.size,
        listLines: listLines.size,
        splitWords,
        cutOff: line.scrollWidth > line.clientWidth,
      };
    };
    const [ownLead, ownList] = [lead.textContent, list.textContent];
    const shown = measure();
    const others = all.map((sentence) => {
      const start = sentence.lastIndexOf(" for ") + 5;
      const at = start > 4 ? start : sentence.indexOf(" covers ") + 8;
      lead.textContent = sentence.slice(0, at);
      list.textContent = sentence.slice(at);
      return measure();
    });
    lead.textContent = ownLead;
    list.textContent = ownList;
    const box = (element: Element) => {
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return { top, bottom, left, right };
    };
    const [back, confirm] = [...document.querySelectorAll("footer button")];
    return {
      shown,
      others,
      line: box(line),
      back: box(back!),
      confirm: box(confirm!),
      bar: box(document.querySelector("footer [role=progressbar]")!),
    };
  }, sentences);

function expectClear(place: Awaited<ReturnType<typeof readSentence>>) {
  expect(place.shown.cutOff).toBe(false);
  expect(place.shown.splitWords).toEqual([]);
  expect(place.line.top).toBeGreaterThanOrEqual(place.bar.bottom);
  for (const button of [place.back, place.confirm]) {
    expect(
      place.line.bottom <= button.top ||
        place.line.left >= button.right ||
        place.line.right <= button.left,
    ).toBe(true);
  }
}

for (const { ownRow, ...viewport } of [
  { width: 320, height: 640, ownRow: true },
  { width: 360, height: 740, ownRow: true },
  { width: 389, height: 844, ownRow: true },
  { width: 390, height: 844, ownRow: false },
  { width: 430, height: 932, ownRow: false },
]) {
  test.describe(`the sentence at ${viewport.width}`, () => {
    test.use({ viewport });

    test("takes two lines at most, whatever is missing", async ({ page }) => {
      await openDeck(page, DECKS[0], draftFor([LONGEST[0]!]));
      const { others } = await readSentence(
        page,
        SENTENCES.map(({ short }) => asRead(short)),
      );
      expect(others.length).toBe(SENTENCES.length);
      expect(
        others.filter(
          ({ lines, listLines, cutOff, splitWords }) =>
            lines > 2 || listLines > 1 || cutOff || splitWords.length > 0,
        ),
      ).toEqual([]);
    });

    for (const one of LONGEST) {
      test(`stays clear of the buttons with ${one.cardIds.join(", ")}`, async ({
        page,
      }) => {
        await openDeck(page, STEP[one.deck], draftFor([one]));
        const place = await readSentence(page);
        expect(place.shown.text).toBe(asRead(one.short));
        expect(place.shown.lines).toBeLessThanOrEqual(2);
        expect(place.shown.listLines).toBe(1);
        expectClear(place);
        expect(place.line.bottom <= place.back.top).toBe(ownRow);
        await expect(
          page.getByRole("button", { name: "Confirm", exact: true }),
        ).toHaveAccessibleDescription(asRead(one.short));
      });
    }

    test("names every missing part under the chips on final review", async ({
      page,
    }) => {
      for (const ownCard of [0, 1]) {
        const cases = LONGEST.filter((_one, index) => index % 2 === ownCard);
        await openWithDraft(page, "final-review", draftFor(cases));
        for (const { full } of cases) {
          const note = page
            .getByRole("article")
            .getByText(full, { exact: true });
          const { right, gap, type } = await note.evaluate((element) => {
            const range = document.createRange();
            const text = document.createTreeWalker(
              element,
              NodeFilter.SHOW_TEXT,
            );
            const rects: DOMRect[] = [];
            while (text.nextNode()) {
              range.selectNodeContents(text.currentNode);
              rects.push(...range.getClientRects());
            }
            const { fontSize, lineHeight, fontWeight, color } =
              getComputedStyle(element);
            const row = element.parentElement!;
            const chips = row.previousElementSibling!;
            return {
              right: Math.max(...rects.map((rect) => rect.right)),
              gap:
                row.getBoundingClientRect().top -
                chips.getBoundingClientRect().bottom,
              type: [fontSize, lineHeight, fontWeight, color],
            };
          });
          expect(gap).toBeCloseTo(6, 0);
          expect(type).toEqual(["12px", "14px", "500", "rgb(0, 0, 0)"]);
          const rule = (await page.getByRole("article").boundingBox())!;
          expect(right).toBeLessThanOrEqual(rule.x + rule.width);
        }
      }
    });
  });
}

test.describe("the whole sentence at 640", () => {
  test.use({ viewport: { width: 640, height: 1400 } });

  test("leaves the footer its height at three lines", async ({ page }) => {
    const draft = draftFor([
      {
        deck: "decisionApproaches",
        cardIds: [OWN_CARD],
        missing: [],
        full: "",
        short: "",
      },
    ]);
    await openDeck(page, DECKS[2], null);
    const footer = page.getByRole("contentinfo");
    const height = (await footer.boundingBox())!.height;
    await openWithDraft(page, DECKS[2].step, draft);
    await expect(page.locator("[data-card-id]").first()).toBeVisible();
    const line = footer.getByRole("status");
    expect((await line.boundingBox())!.height).toBe(60);
    expect((await footer.boundingBox())!.height).toBe(height);
    const bar = (await footer.getByRole("progressbar").boundingBox())!;
    expect((await line.boundingBox())!.y).toBeGreaterThanOrEqual(
      bar.y + bar.height,
    );
  });
});

for (const width of [320, 390]) {
  test.describe(`text at 200 percent at ${width}`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("gives the sentence its own row above the buttons", async ({
      page,
    }) => {
      for (const one of LONGEST) {
        await openWithDraft(page, STEP[one.deck].step, draftFor([one]));
        await doubleText(page, "footer");
        const place = await readSentence(page);
        expect(place.shown.text).toBe(asRead(one.short));
        expect(place.line.bottom).toBeLessThanOrEqual(place.back.top);
        expectClear(place);
      }
    });
  });
}

const own = (n: number) => `00000000-0000-4000-8000-00000000020${n}`;

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test.describe(`final review at ${viewport.width}`, () => {
    test.use({ viewport });

    test("says how many sections are empty, above the Rule", async ({
      page,
    }) => {
      await page.addInitScript(
        (stored) => localStorage.setItem("create-flow-anonymous", stored),
        JSON.stringify({
          title: "Tern Street Tool Library",
          selectedCommunicationMethodIds: ["signal"],
          selectedMembershipMethodIds: [own(1)],
          selectedDecisionApproachIds: [own(2)],
          selectedConflictManagementIds: [own(3)],
          communicationMethodDetailsById: {
            signal: {
              corePrinciple: "We talk in the open.",
              logisticsAdmin: "",
              codeOfConduct: "",
            },
          },
          customMethodCardMetaById: {
            [own(1)]: { label: "Open door", supportText: "Anyone can join." },
            [own(2)]: { label: "Show of hands", supportText: "We vote." },
            [own(3)]: { label: "Tea first", supportText: "We sit down." },
          },
        }),
      );
      await page.goto("/create/final-review", { waitUntil: "networkidle" });
      await expect(
        page.getByRole("button", { name: /^(Continue|Finish)/ }),
      ).toBeEnabled();
      const notice = page.getByText("2 sections have nothing written yet");
      await expect(notice).toBeVisible();
      const rule = (await page.getByRole("article").boundingBox())!;
      const words = (await notice.boundingBox())!;
      expect(words.y + words.height).toBeLessThan(rule.y);
      expect(words.x).toBeGreaterThanOrEqual(rule.x);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBe(0);
    });
  });
}

const LOADING_WINDOWS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
];
const LOADING_DRAFTS = [
  ...PATHS,
  {
    path: "a small worker co-op",
    draft: {
      title: "Tern Street Tool Library",
      selectedOrganizationTypeIds: ["workersCoop"],
      selectedScaleIds: ["regional"],
      selectedCommunitySizeIds: ["thirteenToOneHundred"],
      selectedMaturityIds: ["established"],
    },
  },
];

const readPlaces = (page: Page) =>
  page.evaluate(() => {
    const round = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    };
    const list = document.querySelector('[data-figma-node="19750:19149"]')!;
    return {
      title: round(document.querySelector("main h1")!),
      tiles: [...list.querySelectorAll(".grid > *")].map(round),
      seeAll: [...list.querySelectorAll(":scope > :last-child:not(.grid)")].map(
        round,
      ),
    };
  });

/** Opens a deck and keeps its cards loading until `finish` is called. */
async function openLoadingDeck(page: Page, deck: Deck, draft: object | null) {
  let finish = () => {};
  const held = new Promise<void>((resolve) => (finish = resolve));
  await page.route("**/api/auth/session", async (route) => {
    await held;
    await route.fulfill({ json: { user: null } });
  });
  await page.addInitScript(
    (stored) => stored && localStorage.setItem("create-flow-anonymous", stored),
    draft && JSON.stringify(draft),
  );
  const asked = page.waitForRequest("**/api/auth/session");
  await page.goto(`/create/${deck.step}`);
  await asked;
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByText("Loading agreements")).toHaveCount(1);
  await expect(page.locator("main h1")).toBeVisible();
  return finish;
}

for (const viewport of LOADING_WINDOWS) {
  test.describe(`loading cards at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const { path, draft } of LOADING_DRAFTS) {
      for (const deck of DECKS) {
        test(`${deck.step} keeps every card's place, ${path}`, async ({
          page,
        }) => {
          const finish = await openLoadingDeck(page, deck, draft);
          await expect(page.locator("[data-card-id]").first()).toBeHidden();
          const before = await readPlaces(page);
          expect(before.tiles.length).toBeGreaterThan(1);
          finish();
          await expect(page.locator("[data-card-id]").first()).toBeVisible();
          expect(await readPlaces(page)).toEqual(before);
        });
      }
    }
  });
}

test("loading cards cannot take focus", async ({ page }) => {
  await openLoadingDeck(page, DECKS[0], null);
  const focused = await page.evaluate(() => {
    const list = document.querySelector('[data-figma-node="19750:19149"]')!;
    return [...list.querySelectorAll<HTMLElement>("*")].filter((element) => {
      element.focus();
      return document.activeElement === element;
    }).length;
  });
  expect(focused).toBe(0);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`loading cards with motion set to ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openLoadingDeck(page, DECKS[0], null);
    const strengths = await page
      .locator(".motion-pulse")
      .first()
      .evaluate(async (bars) => {
        const seen = new Set<string>();
        for (let read = 0; read < 10; read++) {
          seen.add(getComputedStyle(bars).opacity);
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return [...seen];
      });
    if (reducedMotion === "reduce") expect(strengths).toEqual(["1"]);
    else expect(strengths.length).toBeGreaterThan(1);

    const readTimes = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((shape) => {
          const { animationDelay, animationDuration, animationIterationCount } =
            getComputedStyle(shape);
          return [animationDelay, animationDuration, animationIterationCount];
        });
    expect((await readTimes(".motion-late"))[0]).toBe("0.2s");
    expect(await readTimes(".motion-pulse")).toEqual(
      reducedMotion === "reduce" ? ["0s", "0s", "1"] : ["0s", "1s", "5"],
    );
  });
}

test("the next card step is fetched while the step before it is open", async ({
  page,
}) => {
  const ahead = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === `/create/${DECKS[0].step}` &&
      "rsc" in request.headers(),
  );
  await page.goto("/create/core-values");
  await ahead;
});
