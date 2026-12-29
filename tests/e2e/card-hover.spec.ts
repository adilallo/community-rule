import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * The line inside a card, row or chip under a mouse and while pressed. Needs
 * no database: the draft is in the browser.
 */
const NONE = "rgba(0, 0, 0, 0)";
const DARK = "rgba(0, 0, 0, 0.6)";
const PALE = "rgb(253, 250, 168)";
const LIGHT_GRAY = "rgb(228, 228, 228)";
const NEXT_TO_BLACK = "rgb(20, 20, 20)";
const NEXT_GRAY = "rgb(48, 48, 48)";

const DECK = "/create/communication-methods";
const VALUES = "/create/core-values";
const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCommunicationMethodIds: ["signal"],
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: { ecology: { meaning: "", signals: "" } },
};

const inDialog = (page: Page) =>
  page.locator("[role=dialog]:not([data-nextjs-dialog])");
const node = (page: Page, id: string) =>
  page.locator(`[data-figma-node="${id}"]`);
const agreement = (page: Page, id: string) =>
  node(page, "16775:28761").filter({
    has: page.locator(`[data-card-id="${id}"]`),
  });
const zine = (page: Page, slug: string) =>
  page.locator(`[data-figma-node="22137:893478"][href="/blog/${slug}"]`);
const seeAll = (page: Page) =>
  page.getByRole("button", { name: /^See all/ }).click();

type Kind = {
  name: string;
  path: string;
  open?: (_page: Page) => Promise<void>;
  find: (_page: Page) => Locator;
  edge: string;
  fill?: string;
};

const KINDS: Kind[] = [
  {
    name: "an agreement card",
    path: DECK,
    open: seeAll,
    find: (page) => agreement(page, "accounts-and-keys"),
    edge: DARK,
    fill: LIGHT_GRAY,
  },
  {
    name: "a picked agreement card",
    path: DECK,
    open: seeAll,
    find: (page) => agreement(page, "signal"),
    edge: DARK,
    fill: LIGHT_GRAY,
  },
  {
    name: "the tile to write your own",
    path: DECK,
    open: seeAll,
    find: (page) => page.getByRole("button", { name: /^Write your own/ }),
    edge: PALE,
    fill: NEXT_TO_BLACK,
  },
  {
    name: "a section row",
    path: VALUES,
    open: (page) =>
      page
        .getByRole("main")
        .getByRole("button", { name: /^Ecology/ })
        .first()
        .click(),
    find: (page) => inDialog(page).locator("button[data-figma-node]").first(),
    edge: PALE,
    fill: NEXT_GRAY,
  },
  {
    name: "a row of an agreement",
    path: DECK,
    open: async (page) => {
      await seeAll(page);
      await page.locator('[data-card-id="accounts-and-keys"]').click();
      await inDialog(page)
        .getByRole("button", { name: "Generate draft", exact: true })
        .click();
    },
    find: (page) =>
      inDialog(page).getByRole("button", { name: "Norms", exact: true }),
    edge: PALE,
    fill: NEXT_GRAY,
  },
  {
    name: "a value chip",
    path: VALUES,
    find: (page) =>
      page
        .getByRole("main")
        .getByRole("button", { name: "Consensus", exact: true }),
    edge: PALE,
  },
  {
    name: "a template card",
    path: "/templates",
    find: (page) => node(page, "19706:12111").first(),
    edge: DARK,
  },
  {
    name: "a colored card",
    path: "/",
    find: (page) => node(page, "18632-10668").getByRole("link").last(),
    edge: DARK,
  },
  {
    name: "a zine card",
    path: "/learn",
    find: (page) => zine(page, "not-all-at-once"),
    edge: DARK,
  },
  {
    name: "a dark zine card",
    path: "/learn",
    find: (page) => zine(page, "resolving-active-conflicts"),
    edge: PALE,
  },
  {
    name: "a dark story card",
    path: "/learn",
    find: (page) => page.locator('a[href^="/use-cases/mutual-aid"]').first(),
    edge: PALE,
  },
  {
    name: "a light story card",
    path: "/learn",
    find: (page) => page.locator('a[href^="/use-cases/"]').nth(1),
    edge: DARK,
  },
];

const center = (card: Locator) =>
  card.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );

async function open(page: Page, { path, open, find }: Kind) {
  await page.addInitScript((value) => {
    localStorage.setItem("create-flow-anonymous", value);
    // A card left open would open again on the next load and cover the page.
    sessionStorage.clear();
  }, JSON.stringify(draft));
  await page.goto(path, { waitUntil: "networkidle" });
  await open?.(page);
  const card = find(page);
  await center(card);
  // A dialog that is still moving in has no fixed place to measure.
  await card.evaluate((el) =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => (effect as KeyframeEffect).target?.contains(el))
        .map(({ finished }) => finished),
    ),
  );
  // Nothing opens, so the card is still there after the press.
  await page.evaluate(() =>
    window.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true },
    ),
  );
  return card;
}

const edgeOf = (card: Locator) =>
  card.evaluate((el) => getComputedStyle(el, "::before").borderTopColor);
const fillOf = (card: Locator) =>
  card.evaluate((el) => getComputedStyle(el).backgroundColor);
/** Everything that has to stay as it is. */
const shapeOf = (card: Locator) =>
  card.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const own = getComputedStyle(el);
    const line = getComputedStyle(el, "::before");
    const dashes = el.querySelector("rect");
    return {
      box: [x, y, width, height],
      line: [line.width, line.height, line.borderTopWidth],
      outline: `${own.outlineWidth} ${own.outlineColor}`,
      opacity: own.opacity,
      transform: own.transform,
      dashes: dashes && getComputedStyle(dashes).strokeWidth,
    };
  });

for (const kind of KINDS) {
  test(`${kind.name} keeps its shape under a mouse and pressed`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "A phone has no mouse.");
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const card = await open(page, kind);
      await page.mouse.move(0, 0);
      await expect.poll(() => edgeOf(card)).toBe(NONE);
      const shape = await shapeOf(card);
      const fill = await fillOf(card);
      expect(shape.opacity).toBe("1");

      await card.hover();
      await expect.poll(() => edgeOf(card)).toBe(kind.edge);
      expect(await fillOf(card)).toBe(fill);
      expect(await shapeOf(card)).toEqual(shape);

      await page.mouse.down();
      await expect.poll(() => fillOf(card)).toBe(kind.fill ?? fill);
      await expect.poll(() => edgeOf(card)).toBe(kind.edge);
      expect(await shapeOf(card)).toEqual(shape);

      await page.mouse.up();
      await page.mouse.move(0, 0);
      await expect.poll(() => fillOf(card)).toBe(fill);
      await expect.poll(() => edgeOf(card)).toBe(NONE);
      expect(await shapeOf(card)).toEqual(shape);
    }
  });
}

test("a phone keeps no line after a tap", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Only a touch screen has no mouse.");
  for (const kind of KINDS) {
    const card = await open(page, kind);
    const fill = await fillOf(card);
    await card.tap();
    await expect.poll(() => edgeOf(card), kind.name).toBe(NONE);
    await expect.poll(() => fillOf(card), kind.name).toBe(fill);
  }
});

test("a phone keeps no line on a card whose dialog was closed", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Only a touch screen has no mouse.");
  await page.goto(DECK, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^See all/ }).tap();
  const card = agreement(page, "accounts-and-keys");
  const fill = await fillOf(card);
  await card.tap();
  await expect(inDialog(page)).toBeVisible();
  await inDialog(page)
    .getByRole("button", { name: "Close", exact: true })
    .tap();
  await expect(inDialog(page)).toBeHidden();
  await expect.poll(() => edgeOf(card)).toBe(NONE);
  await expect.poll(() => fillOf(card)).toBe(fill);
});

test("a finger that scrolls lets go of the card", async ({
  browser,
  browserName,
  isMobile,
  baseURL,
}) => {
  test.skip(
    browserName !== "chromium" || isMobile,
    "Only Chromium can be told to drag a finger.",
  );
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const card = await open(page, KINDS[0]!);
    // The opened deck is still moving into place.
    await card.tap({ trial: true });
    const fill = await fillOf(card);
    const { x, y, width, height } = (await card.boundingBox())!;
    const looks = await card.evaluateHandle((el) => {
      const look = () => ({
        fill: getComputedStyle(el).backgroundColor,
        edge: getComputedStyle(el, "::before").borderTopColor,
        top: el.getBoundingClientRect().y,
      });
      const seen = { pressed: look(), lifted: look() };
      const watch = () => {
        if (el.matches(":active")) seen.pressed = look();
        requestAnimationFrame(watch);
      };
      watch();
      addEventListener("touchend", () => (seen.lifted = look()), true);
      return seen;
    });
    const finger = await context.newCDPSession(page);
    // Slow enough that the card counts as pressed before the page moves.
    await finger.send("Input.synthesizeScrollGesture", {
      x: x + width / 2,
      y: y + height / 2,
      yDistance: -100,
      speed: 40,
      preventFling: true,
      gestureSourceType: "touch",
    });
    const { pressed, lifted } = await looks.jsonValue();
    expect(pressed.fill).toBe(LIGHT_GRAY);
    expect(pressed.edge).toBe(DARK);
    expect(lifted.top).toBeLessThan(y - 40);
    expect(lifted.fill).toBe(fill);
    expect(lifted.edge).toBe(NONE);
  } finally {
    await context.close();
  }
});

test("the line fades in 120 and shows in 80 when pressed", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "A phone has no mouse.");
  const card = await open(page, KINDS[0]!);
  const times = () =>
    card.evaluate((el) => [
      getComputedStyle(el, "::before").transitionDuration,
      getComputedStyle(el).transitionDuration,
    ]);
  await card.hover();
  expect(await times()).toEqual(["0.12s", "0.12s"]);
  await page.mouse.down();
  expect(await times()).toEqual(["0.08s", "0.08s"]);
  await page.mouse.up();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(0, 0);
  expect(await times()).toEqual(["0s", "0s"]);
  expect(await edgeOf(card)).toBe(NONE);
  await card.hover();
  expect(await edgeOf(card)).toBe(DARK);
});

test("the focus ring shows at once around a card under the mouse", async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile, "A phone has no mouse.");
  for (const kind of KINDS.filter(({ path }) => path === "/learn")) {
    const card = await open(page, kind);
    // A focus after a key counts as one by keyboard.
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    await center(card);
    await card.hover();
    await expect.poll(() => edgeOf(card)).toBe(kind.edge);
    const ring = await card.evaluate((el: HTMLElement) => {
      el.focus({ preventScroll: true });
      const { boxShadow, transitionDuration } = getComputedStyle(el);
      return { boxShadow, transitionDuration };
    });
    expect(ring.boxShadow, kind.name).toMatch(/0px 0px 0px \dpx/);
    expect(ring.transitionDuration).toBe("0s");
    expect(await edgeOf(card)).toBe(kind.edge);
  }
});

test("the Rule on Home, where only the name opens, has no line", async ({
  page,
  isMobile,
}) => {
  const card = page
    .getByRole("article")
    .filter({ has: page.getByTestId("rule-title-edit") });
  const look = () =>
    card.evaluate((el) => {
      const own = getComputedStyle(el);
      const before = getComputedStyle(el, "::before");
      const { x, y, width, height } = el.getBoundingClientRect();
      return {
        line: before.content,
        edge: before.borderTopColor,
        fill: own.backgroundColor,
        cursor: own.cursor,
        box: [x, y, width, height],
        // Zero says that the values above are not on their way to others.
        moving: el.getAnimations({ subtree: true }).length,
      };
    });
  for (const width of isMobile ? [390] : [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    await center(card);
    // Firefox moves the page by one more pixel a few frames after a scroll.
    await card.evaluate(async (el) => {
      let place = NaN;
      for (let same = 0; same < 10; ) {
        await new Promise(requestAnimationFrame);
        const { y } = el.getBoundingClientRect();
        same = y === place ? same + 1 : 0;
        place = y;
      }
    });
    const rest = await look();
    expect(rest.line).toMatch(/^(none|normal)$/);
    expect(rest).toMatchObject({ cursor: "auto", moving: 0 });

    // The strip above the name.
    const position = { x: rest.box[2]! / 2, y: 6 };
    if (isMobile) {
      await card.tap({ position });
      expect(await look()).toEqual(rest);
    } else {
      await card.hover({ position });
      expect(await look()).toEqual(rest);
      await page.mouse.down();
      expect(await look()).toEqual(rest);
      await page.mouse.up();
    }
    await expect(inDialog(page)).toHaveCount(0);

    await expect(card.getByTestId("rule-title-edit")).toHaveRole("button");
    expect(
      await card.evaluate((el) => ({
        wrapped: Boolean(el.closest("a, button, [role=button], [role=link]")),
        line: el.classList.contains("card-edge"),
      })),
    ).toEqual({ wrapped: false, line: false });
  }
});
