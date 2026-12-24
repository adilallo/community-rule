import { expect, test, type Page } from "@playwright/test";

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

/** Some decks show every agreement at once on a template, with no See all. */
async function seeAll(page: Page) {
  const button = page.getByRole("button", { name: /^See all/ });
  if (await button.isVisible()) await button.click();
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
  { step }: Deck,
  width: number,
) {
  // Decisions has its title beside the agreements from 1024.
  if (step === "decision-approaches" && width >= 1024) {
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
          expectDeck(await readDeck(page), gap, deck, viewport.width);
          await seeAll(page);
          expectDeck(await readDeck(page), gap, deck, viewport.width);
        });
      }
    });
  }
}

/** Where the title, the agreements and See all sit between the two bars. */
const readPlace = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector("[data-create-flow-main]")!;
    const bar = main.getBoundingClientRect();
    const title = document.querySelector("main h1")!.getBoundingClientRect();
    const deck = document
      .querySelector('[data-figma-node="19750:19149"]')!
      .getBoundingClientRect();
    return {
      above: title.top - bar.top,
      below: bar.bottom - deck.bottom,
      free: bar.height - (deck.bottom - title.top),
      scrolls: main.scrollHeight > main.clientHeight,
    };
  });

/** Where every agreement and the title are. */
const readTops = (page: Page) =>
  page
    .locator("main h1, [data-card-id]")
    .evaluateAll((parts) =>
      parts.map((part) => part.getBoundingClientRect().top),
    );

for (const { fits, start, end = 96, decks, ...viewport } of [
  { width: 390, height: 844, fits: false, start: 44, decks: THREE_DECKS },
  { width: 390, height: 844, fits: false, start: 44, end: 48, decks: DECIDE },
  { width: 768, height: 1024, fits: true, start: 36, decks: THREE_DECKS },
  { width: 768, height: 1024, fits: false, start: 52, end: 52, decks: DECIDE },
  { width: 768, height: 1400, fits: true, start: 52, decks: DECIDE },
  { width: 1024, height: 768, fits: false, start: 12, decks: THREE_DECKS },
  { width: 1280, height: 800, fits: true, start: 12, decks: THREE_DECKS },
  { width: 1440, height: 900, fits: true, start: 12, decks: THREE_DECKS },
  { width: 1440, height: 1200, fits: true, start: 12, decks: THREE_DECKS },
]) {
  test.describe(`between the bars at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of decks) {
      test(`${deck.step} ${fits ? "sits in the middle" : "starts at the top"}, and See all at the top`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        const place = await readPlace(page);
        expect(place.free >= 0).toBe(fits);
        expect(place.scrolls).toBe(!fits);
        if (fits) {
          expect(Math.abs(place.above - place.below)).toBeLessThanOrEqual(1);
        } else {
          expect(place.above).toBeCloseTo(start, 0);
          await page
            .locator("[data-create-flow-main]")
            .evaluate((main) => main.scrollTo(0, main.scrollHeight));
          expect((await readPlace(page)).below).toBeCloseTo(end, 0);
        }

        await seeAll(page);
        await page
          .locator("[data-create-flow-main]")
          .evaluate((main) => main.scrollTo(0, 0));
        expect((await readPlace(page)).above).toBeCloseTo(start, 0);

        await page.getByRole("button", { name: "Show less" }).click();
        if (fits) expect(await readPlace(page)).toEqual(place);
      });
    }
  });
}

test.describe("a template that shows every agreement", () => {
  test.use({ viewport: { width: 1440, height: 1200 } });

  test("starts at the top, under its search box", async ({ page }) => {
    await openDeck(page, DECKS[0], PATHS[1]!.draft);
    await expect(
      page.getByRole("button", { name: "Search", exact: true }),
    ).toBeVisible();
    expect((await readPlace(page)).above).toBeCloseTo(12, 0);
  });
});

test.describe("a window too short to keep the footer in view", () => {
  test.use({ viewport: { width: 800, height: 440 } });

  test("starts at the top", async ({ page }) => {
    await openDeck(page, DECKS[0], null);
    expect((await readPlace(page)).above).toBeCloseTo(36, 0);
  });
});

for (const viewport of [
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]) {
  test.describe(`picking at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const deck of THREE_DECKS) {
      test(`${deck.step} moves nothing, nor does taking it out`, async ({
        page,
      }) => {
        await openDeck(page, deck, null);
        const before = await readTops(page);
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
        expect(await readTops(page)).toEqual(before);

        await card.click();
        await dialog
          .getByRole("button", { name: "Deselect", exact: true })
          .click();
        const undo = page.getByRole("button", { name: "Undo", exact: true });
        await expect(undo).toBeVisible();
        expect(await readTops(page)).toEqual(before);

        await undo.click();
        await expect(card).toHaveAttribute("aria-pressed", "true");
        expect(await readTops(page)).toEqual(before);
      });
    }
  });
}

test("the Undo message has only Undo and goes away when the person moves on", async ({
  page,
}) => {
  await openDeck(page, DECKS[0], null);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const cards = page.locator("[data-card-id]");
  const message = page.getByText("is not in your Rule now.");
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
  await expect(message).toHaveCount(0);
  await press("Add to Rule");

  await cards.nth(2).click();
  await press("Deselect");
  await expect(message).toBeVisible();
  await press("Confirm");
  await expect(page).not.toHaveURL(/communication-methods/);
  await expect(message).toHaveCount(0);
});

test.describe("Decisions on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("its title starts at the left", async ({ page }) => {
    await openDeck(page, DECKS[2], null);
    expect(
      await page
        .locator("main h1")
        .evaluate((el) => getComputedStyle(el).textAlign),
    ).toMatch(/^(left|start)$/);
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

test("opening Search moves no agreement", async ({ page }) => {
  await openDeck(page, DECKS[0], null);
  await seeAll(page);
  const tops = () =>
    page
      .locator("[data-card-id]")
      .evaluateAll((cards) =>
        cards.map((card) => card.getBoundingClientRect().top),
      );
  const before = await tops();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Write one", exact: true }),
  ).toHaveCount(0);
  expect(await tops()).toEqual(before);
});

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
