import { test, expect, type Page } from "@playwright/test";
import { stubDestructiveApis } from "./helpers";

const DRAFT = {
  title: "Juniper Street Food Share",
  communityContext:
    "Neighbors on Juniper Street who collect, cook and share food with anyone who needs it, twice a week.",
  selectedCommunicationMethodIds: ["in-person-meetings", "loomio"],
  selectedMembershipMethodIds: ["members-approve-new-members", "vouching"],
  selectedDecisionApproachIds: [
    "consensus-decision-making",
    "modified-consensus",
  ],
  selectedConflictManagementIds: ["conflict-ladder", "mediation"],
};

/** No cards and no words: the shortest Rule final review can show. */
const SHORT_DRAFT = { title: "Juniper" };

const LONG_DRAFT = {
  ...DRAFT,
  communityContext: `${DRAFT.communityContext} `.repeat(8),
};

/**
 * The card on screen. While the page streams in, a hidden copy of it sits
 * outside the main region, measures 0 and matches the same selectors.
 */
function shownCard(page: Page) {
  return page
    .locator("[data-create-flow-main]")
    .locator('[class*="rule-m"], [class*="rule-l"]')
    .first();
}

/** The middle of the heading with its text, and the card's box. */
async function middles(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector("[data-create-flow-main]")!;
    const heading = region.querySelector("h1")!.getBoundingClientRect();
    const text = region.querySelector("h1 + p")!.getBoundingClientRect();
    const card = region
      .querySelector('[class*="rule-m"], [class*="rule-l"]')!
      .getBoundingClientRect();
    return {
      heading: (heading.top + text.bottom) / 2,
      card: (card.top + card.bottom) / 2,
      cardTop: card.top,
      region: region.getBoundingClientRect().top,
    };
  });
}

/** Where the heading and the card sit, with the card scrolled to its end. */
async function scrollToEnd(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector("[data-create-flow-main]")!;
    const heading = region.querySelector("h1")!;
    const before = heading.getBoundingClientRect().top;
    region.scrollTop = region.scrollHeight;
    const card = region
      .querySelector('[class*="rule-m"], [class*="rule-l"]')!
      .getBoundingClientRect();
    return {
      scrolled: region.scrollTop,
      moved: heading.getBoundingClientRect().top - before,
      spaceUnderCard:
        document
          .querySelector('footer [role="progressbar"], footer button')!
          .getBoundingClientRect().top - card.bottom,
    };
  });
}

async function openWith(page: Page, draft: object) {
  await page.addInitScript((value) => {
    localStorage.setItem("create-flow-anonymous", JSON.stringify(value));
  }, draft);
}

test.describe("Final review layout", () => {
  test.beforeEach(async ({ page }) => {
    await stubDestructiveApis(page);
    await openWith(page, DRAFT);
  });

  for (const width of [640, 1280]) {
    test(`the heading stays put while the card scrolls at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/create/final-review");
      await page.getByRole("button", { name: "Mediation" }).waitFor();

      const end = await scrollToEnd(page);
      expect(end.scrolled).toBeGreaterThan(50);
      expect(Math.abs(end.moved)).toBeLessThanOrEqual(1);
      expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
    });
  }

  test("a chip reached by keyboard is not behind the heading at 640", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 640 });
    await page.goto("/create/final-review");
    await page.getByRole("button", { name: "Mediation" }).waitFor();
    await scrollToEnd(page);

    const first = page.getByRole("button", { name: "In-person meetings" });
    await first.focus();
    const heading = await page.locator("h1 + p").first().boundingBox();
    const chip = await first.boundingBox();
    expect(chip!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height);
  });

  test("a short Rule shares the heading's middle line", async ({ page }) => {
    await openWith(page, SHORT_DRAFT);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/create/final-review");
    await shownCard(page).getByText("No values yet").waitFor();

    const at = await middles(page);
    expect(Math.abs(at.heading - 400)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.card - 400)).toBeLessThanOrEqual(1);
    expect((await scrollToEnd(page)).scrolled).toBe(0);
  });

  test("a long Rule starts at the top and scrolls beside the heading", async ({
    page,
  }) => {
    await openWith(page, LONG_DRAFT);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/create/final-review");
    await page.getByRole("button", { name: "Mediation" }).waitFor();

    const warning = await page
      .getByRole("alert")
      .filter({ hasText: "These still need words" })
      .boundingBox();
    const at = await middles(page);
    expect(warning!.y).toBeGreaterThanOrEqual(at.region);
    expect(at.cardTop).toBeGreaterThan(warning!.y);
    expect(Math.abs(at.heading - 400)).toBeLessThanOrEqual(1);

    const end = await scrollToEnd(page);
    expect(end.scrolled).toBeGreaterThan(200);
    expect(Math.abs(end.moved)).toBeLessThanOrEqual(1);
    expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
  });
});

test.describe("Template detail layout", () => {
  test.beforeEach(async ({ page }) => {
    await stubDestructiveApis(page);
  });

  test("the card shares the heading's middle line when it fits", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/create/review-template/consensus");
    await shownCard(page).waitFor();

    const at = await middles(page);
    expect(Math.abs(at.heading - 400)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.card - 400)).toBeLessThanOrEqual(1);
  });

  test("a card taller than the window starts at the top and scrolls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 560 });
    await page.goto("/create/review-template/consensus");
    await shownCard(page).waitFor();

    const at = await middles(page);
    expect(at.cardTop).toBeGreaterThanOrEqual(at.region);
    expect(Math.abs(at.heading - 280)).toBeLessThanOrEqual(1);

    const end = await scrollToEnd(page);
    expect(end.scrolled).toBeGreaterThan(50);
    expect(Math.abs(end.moved)).toBeLessThanOrEqual(1);
    expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
  });
});
