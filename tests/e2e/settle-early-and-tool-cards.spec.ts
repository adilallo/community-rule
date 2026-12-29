import { expect, test, type Locator, type Page } from "@playwright/test";
import about from "../../messages/en/pages/about.json";
import home from "../../messages/en/pages/home.json";

const DRAFT = {
  title: "Fern Street Garden",
  selectedMembershipMethodIds: ["open-admission"],
  selectedDecisionApproachIds: ["lazy-consensus"],
  selectedConflictManagementIds: ["mediation"],
};

const { features } = home.featureGrid;
const STEPS = [
  {
    card: features.membershipGuidance.title,
    step: "membership-methods",
    picked: "open-admission",
  },
  {
    card: features.decisionMaking.title,
    step: "decision-approaches",
    picked: "lazy-consensus",
  },
  {
    card: features.conflictResolution.title,
    step: "conflict-management",
    picked: "mediation",
  },
];

const toolCards = (page: Page) =>
  page.locator('[data-figma-node="18632-10668"] a:has(svg)');
const questions = (page: Page) =>
  page.locator('[data-figma-node="24230:852"] li');

/** Boxes of the cards, and what their text does inside them. */
const measure = (cards: Locator) =>
  cards.evaluateAll((all) =>
    all.map((card) => {
      const { x, y, width, height } = card.getBoundingClientRect();
      const range = document.createRange();
      const cutOff: string[] = [];
      let lastLine: string[] = [];
      let lastTop = -Infinity;
      const text = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      for (let node = text.nextNode(); node; node = text.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const box = range.getBoundingClientRect();
          if (
            box.left < x ||
            box.right > x + width ||
            box.top < y ||
            box.bottom > y + height
          ) {
            cutOff.push(word[0]);
          }
          if (Math.abs(box.top - lastTop) > 2) lastLine = [];
          lastLine.push(word[0]);
          lastTop = box.top;
        }
      }
      return { x, y, width, height, cutOff, wordsAtEnd: lastLine.length };
    }),
  );

const sideways = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

for (const width of [320, 390, 640, 768, 1023, 1024, 1280, 1440]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("the tool cards on Home share one height and hold their text", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(toolCards(page)).toHaveCount(4);
      const cards = await measure(toolCards(page));
      const heights = cards.map(({ height }) => height);
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.5);
      expect(new Set(cards.map(({ x }) => Math.round(x))).size).toBe(
        width < 640 ? 1 : 2,
      );
      for (const card of cards) {
        expect(card.cutOff).toEqual([]);
        expect(card.wordsAtEnd).toBeGreaterThan(1);
      }
      expect(await sideways(page)).toBe(0);
    });

    test("the four questions on About are one panel and hold their text", async ({
      page,
    }) => {
      await page.goto("/about", { waitUntil: "networkidle" });
      await expect(questions(page)).toHaveCount(4);
      const parts = await measure(questions(page));
      const columns = width < 640 ? 1 : width < 1024 ? 2 : 4;
      expect(new Set(parts.map(({ x }) => Math.round(x))).size).toBe(columns);
      parts.forEach((part, index) => {
        expect(part.cutOff).toEqual([]);
        expect(part.wordsAtEnd).toBeGreaterThan(1);
        const next = parts[index + 1];
        if (next && (index + 1) % columns > 0) {
          expect(next.x).toBeCloseTo(part.x + part.width, 0);
          expect(next.height).toBeCloseTo(part.height, 0);
        }
        const below = parts[index + columns];
        if (below) expect(below.y).toBeCloseTo(part.y + part.height, 0);
      });
      expect(await sideways(page)).toBe(0);
    });
  });
}

test("every tool card's title takes one line at 1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  const lines = await toolCards(page)
    .locator("p:first-child")
    .evaluateAll((titles) =>
      titles.map((title) =>
        Math.round(
          title.getBoundingClientRect().height /
            parseFloat(getComputedStyle(title).lineHeight),
        ),
      ),
    );
  expect(lines).toEqual([1, 1, 1, 1]);
});

for (const width of [320, 1024]) {
  test(`text twice as large stays in its card at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, cards] of [
      ["/", toolCards(page)],
      ["/about", questions(page)],
    ] as const) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(cards).toHaveCount(4);
      await cards.locator("p, h3").evaluateAll((texts) => {
        const sizes = texts.map((text) => {
          const { fontSize, lineHeight } = getComputedStyle(text);
          return [parseFloat(fontSize) * 2, parseFloat(lineHeight) * 2];
        });
        texts.forEach((text, index) => {
          const [fontSize, lineHeight] = sizes[index]!;
          (text as HTMLElement).style.fontSize = `${fontSize}px`;
          (text as HTMLElement).style.lineHeight = `${lineHeight}px`;
        });
      });
      for (const card of await measure(cards)) expect(card.cutOff).toEqual([]);
    }
  });
}

test("About has the figures between the questions and the advice", async ({
  page,
}) => {
  await page.goto("/about");
  const { heading, statsHeading, wishHeading } = about.fourQuestions;
  const tops = await Promise.all(
    [heading, statsHeading, wishHeading].map(async (name) => {
      const box = await page
        .getByRole("heading", { name, exact: true })
        .boundingBox();
      return box!.y;
    }),
  );
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test("About's advice starts at one place beside its heading", async ({
  page,
}) => {
  await page.goto("/about", { waitUntil: "networkidle" });
  const { wishHeading, wishParagraphs } = about.fourQuestions;
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const heading = await page
      .getByRole("heading", { name: wishHeading, exact: true })
      .boundingBox();
    const text = await page.getByText(wishParagraphs[0]!).boundingBox();
    expect(text!.x - heading!.x).toBeCloseTo(392, 0);
  }
});

const browserDraft = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "{}"),
  );
const pickedCard = (page: Page, id: string) =>
  page.locator(`[aria-pressed="true"][data-card-id="${id}"]`);

for (const { card, step, picked } of STEPS) {
  test(`${card} opens its step for a guest with no draft`, async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await toolCards(page).filter({ hasText: card }).click();
    await expect(page).toHaveURL(new RegExp(`/create/${step}$`));
    await expect(page.locator("[data-card-id]").first()).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.locator('[data-card-id][aria-pressed="true"]'),
    ).toHaveCount(0);
  });

  test(`${card} opens its step with a guest's draft`, async ({ page }) => {
    await page.goto("/robots.txt");
    await page.evaluate((draft) => {
      localStorage.setItem("create-flow-anonymous", draft);
      localStorage.setItem("create-flow-anonymous-rev", "1");
    }, JSON.stringify(DRAFT));
    await page.goto("/", { waitUntil: "networkidle" });
    await toolCards(page).filter({ hasText: card }).click();
    await expect(page).toHaveURL(new RegExp(`/create/${step}$`));
    await expect(pickedCard(page, picked)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await browserDraft(page)).toMatchObject(DRAFT);
  });
}

test("a tool card keeps its step open when the account's draft was saved on another", async ({
  page,
}) => {
  const draft = { ...DRAFT, currentStep: "community-structure" };
  const puts: Record<string, unknown>[] = [];
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: { id: "user-1", email: "ana@example.org" } },
    }),
  );
  await page.route("**/api/drafts/me*", async (route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      puts.push(body.payload ?? body);
    }
    await route.fulfill({
      json: { draft: { payload: draft, updatedAt: "2026-01-01T00:00:00Z" } },
    });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const { card, step, picked } = STEPS[0]!;
  await toolCards(page).filter({ hasText: card }).click();
  await expect(pickedCard(page, picked)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/create/${step}$`));
  await expect.poll(() => browserDraft(page)).toMatchObject(DRAFT);
  for (const saved of puts) expect(saved).toMatchObject(DRAFT);
});
