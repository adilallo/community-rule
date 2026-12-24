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

/** Where the heading and the card sit, with the card scrolled to its end. */
async function scrollToEnd(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector("[data-create-flow-main]")!;
    const heading = document.querySelector("h1")!;
    const before = heading.getBoundingClientRect().top;
    region.scrollTop = region.scrollHeight;
    const card = document
      .querySelector('[class*="rule-m"], [class*="rule-l"]')!
      .getBoundingClientRect();
    return {
      scrolled: region.scrollTop,
      moved: heading.getBoundingClientRect().top - before,
      spaceUnderCard: region.getBoundingClientRect().bottom - card.bottom,
    };
  });
}

test.describe("Final review layout", () => {
  test.beforeEach(async ({ page }) => {
    await stubDestructiveApis(page);
    await page.addInitScript((draft) => {
      localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
    }, DRAFT);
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
      expect(end.moved).toBeCloseTo(0, 0);
      expect(end.spaceUnderCard).toBeCloseTo(24, 0);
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
});
