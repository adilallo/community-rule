import { test, expect, type Locator, type Page } from "@playwright/test";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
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
 * outside the main region, measures 0 and matches the same selectors. The gray
 * card that stands in for a template is `aria-hidden`.
 */
function shownCard(page: Page) {
  return page
    .locator("[data-create-flow-main]")
    .locator(
      ':is([class*="rule-m"], [class*="rule-l"]):not([aria-hidden], [aria-hidden] *)',
    )
    .first();
}

/** Where the title starts, and the card's box. */
async function places(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector("[data-create-flow-main]")!;
    const heading = region.querySelector("h1")!.getBoundingClientRect();
    const card = region
      .querySelector('[class*="rule-m"], [class*="rule-l"]')!
      .getBoundingClientRect();
    return {
      title: heading.top,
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

  for (const { width, moves } of [
    // Stacked, the heading goes up with the card and then stays at 115.
    { width: 640, moves: 115 - 208 },
    { width: 1280, moves: 0 },
  ]) {
    test(`the heading stays in view while the card scrolls at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/create/final-review");
      await page.getByRole("button", { name: "Mediation" }).waitFor();

      const end = await scrollToEnd(page);
      expect(end.scrolled).toBeGreaterThan(50);
      expect(Math.abs(end.moved - moves)).toBeLessThanOrEqual(1);
      expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
    });
  }

  for (const width of [640, 768, 1023]) {
    test(`a chip reached by keyboard is not behind the heading at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/create/final-review");
      await page.getByRole("button", { name: "Mediation" }).waitFor();
      await scrollToEnd(page);

      const first = page.getByRole("button", { name: "In-person meetings" });
      await first.focus();
      const headingEnd = await page
        .getByRole("link", { name: "Read the whole Rule" })
        .boundingBox();
      const chip = await first.boundingBox();
      expect(chip!.y).toBeGreaterThanOrEqual(
        headingEnd!.y + headingEnd!.height,
      );
    });
  }

  test("a short Rule sits in the middle beside its heading", async ({
    page,
  }) => {
    await openWith(page, SHORT_DRAFT);
    await page.setViewportSize({ width: 1280, height: 1100 });
    await page.goto("/create/final-review");
    await shownCard(page).getByText("No values yet").waitFor();

    const at = await places(page);
    expect(Math.abs(at.title - 183)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.card - 550)).toBeLessThanOrEqual(1);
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
      .filter({ hasText: "These are still empty" })
      .boundingBox();
    const at = await places(page);
    expect(warning!.y).toBeGreaterThanOrEqual(at.region);
    expect(at.cardTop).toBeGreaterThan(warning!.y);
    expect(Math.abs(at.title - 183)).toBeLessThanOrEqual(1);

    const end = await scrollToEnd(page);
    expect(end.scrolled).toBeGreaterThan(200);
    expect(Math.abs(end.moved)).toBeLessThanOrEqual(1);
    expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
  });

  test("a long Rule with no notice above it starts right under the header", async ({
    page,
  }) => {
    await openWith(
      page,
      buildAppliedTemplateCreateFlowState({
        slug: "consensus",
        body: null,
        mode: "customize",
        identity: {
          title: DRAFT.title,
          communityContext: DRAFT.communityContext,
        },
      }),
    );
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/create/final-review");
    await page.getByRole("button", { name: "Mediation" }).waitFor();

    const at = await places(page);
    expect(at.region).toBe(72);
    expect(Math.abs(at.cardTop - 72)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.title - 183)).toBeLessThanOrEqual(1);
  });

  const CARD_SIZES = [
    {
      width: 1280,
      title: "28px/36px",
      section: "20px/28px",
      mark: 24,
    },
    { width: 390, title: "20px/28px", section: "16px/20px", mark: 16 },
  ];
  for (const { width, title, section, mark } of CARD_SIZES) {
    test(`the card's words and spaces are as drawn at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/create/final-review");
      await page.getByRole("button", { name: "Mediation" }).waitFor();

      const card = await shownCard(page).evaluate((root) => {
        const type = (element: Element) => {
          const { fontSize, lineHeight } = getComputedStyle(element);
          return `${fontSize}/${lineHeight}`;
        };
        const find = (testId: string) =>
          root.querySelector(`[data-testid="${testId}"]`)!;
        const names = [...root.querySelectorAll("p")].filter((p) =>
          [
            "Values",
            "Communication",
            "Membership",
            "Decision-making",
            "Conflict management",
          ].includes(p.textContent ?? ""),
        );
        const box = (element: Element) => element.getBoundingClientRect();
        const header = root.firstElementChild!;
        const [logo, line, name] = [...header.children].map(box);
        const inner =
          box(root).left + parseFloat(getComputedStyle(root).paddingLeft);
        return {
          edge: parseFloat(getComputedStyle(root).paddingLeft),
          spaces: [
            logo.top - box(root).top,
            box(header).bottom - 1 - logo.bottom,
            line.left - logo.right,
            name.left - line.right,
          ],
          lineTaller: line.height - logo.height,
          nameOff: (name.top + name.bottom - logo.top - logo.bottom) / 2,
          leftEdges: [
            logo,
            box(header),
            box(find("rule-description-edit")),
            ...names.map(box),
            ...names.map((row) =>
              box(row.parentElement!.querySelector("button")!),
            ),
          ].map(({ left }) => left - inner),
          descriptionWidth: box(find("rule-description-edit")).width,
          title: type(find("rule-title-edit")),
          description: type(find("rule-description-edit")),
          sections: names.map((name) => {
            const row = name.parentElement!;
            const buttons = [...row.querySelectorAll("button")];
            const add = buttons.at(-1)!;
            const last = buttons.at(-2)?.getBoundingClientRect();
            const plus = add.querySelector("svg")!.getBoundingClientRect();
            const next = row.nextElementSibling?.getBoundingClientRect();
            const box = name.getBoundingClientRect();
            return {
              type: type(name),
              chips: buttons.map((button) => getComputedStyle(button).fontSize),
              nameToChips: buttons[0].getBoundingClientRect().top - box.bottom,
              toNext: next
                ? next.top - row.getBoundingClientRect().bottom
                : null,
              // Beside the last chip, or at the left edge of a new line.
              addAt:
                last && last.bottom > plus.top
                  ? plus.left - last.right - 8
                  : plus.left - box.left,
            };
          }),
        };
      });

      for (const space of card.spaces) {
        expect(Math.abs(space - mark)).toBeLessThanOrEqual(1);
      }
      expect(card.edge).toBe(mark);
      expect(Math.abs(card.lineTaller)).toBeLessThanOrEqual(1);
      expect(Math.abs(card.nameOff)).toBeLessThanOrEqual(1);
      for (const edge of card.leftEdges) {
        expect(Math.abs(edge)).toBeLessThanOrEqual(1);
      }
      expect(card.descriptionWidth).toBeLessThanOrEqual(640);
      expect(card.title).toBe(title);
      expect(card.description).toBe("16px/24px");
      expect(card.sections).toHaveLength(5);
      for (const [index, row] of card.sections.entries()) {
        expect(row.type).toBe(section);
        expect(new Set(row.chips)).toEqual(new Set(["12px"]));
        expect(Math.abs(row.nameToChips - 8)).toBeLessThanOrEqual(1);
        expect(Math.abs(row.addAt)).toBeLessThanOrEqual(1);
        if (index < 4) {
          expect(Math.abs(row.toNext! - 32)).toBeLessThanOrEqual(1);
        }
      }
    });

    test(`every empty question says what to do at ${width}`, async ({
      page,
    }) => {
      await openWith(page, SHORT_DRAFT);
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/create/final-review");
      const card = shownCard(page);
      await expect(
        card.getByText("No values yet. You can add them any time."),
      ).toBeVisible();
      const flags = card.getByText("No agreement yet. Add one to finish.");
      await expect(flags).toHaveCount(4);
      for (const flag of await flags.all()) {
        const row = flag.locator("xpath=..");
        await expect(row.locator("svg")).toBeVisible();
        const add = await row
          .locator("xpath=preceding-sibling::*[1]")
          .boundingBox();
        const box = await row.boundingBox();
        expect(Math.abs(box!.x - add!.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(box!.y - add!.y - add!.height - 6)).toBeLessThanOrEqual(
          1,
        );
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("Template detail layout", () => {
  test.beforeEach(async ({ page }) => {
    await stubDestructiveApis(page);
  });

  test("the card sits in the middle when it fits", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto("/create/review-template/consensus");
    await shownCard(page).waitFor();

    const at = await places(page);
    expect(Math.abs(at.title - 183)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.card - 500)).toBeLessThanOrEqual(1);
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`gray shapes wait before they show, then stop fading (motion: ${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      let answer = () => {};
      const held = new Promise<void>((resolve) => (answer = resolve));
      await page.route(
        "**/create/review-template/consensus?*",
        async (route) => {
          if (!route.request().headers()["next-router-prefetch"]) await held;
          await route.continue();
        },
      );
      await page.goto("/templates", { waitUntil: "networkidle" });
      await page
        .locator('a[href^="/create/review-template/consensus"]')
        .first()
        .click();

      const shapes = page.locator(".motion-late").first();
      await shapes.waitFor();
      const at = (part: Locator, time: number) =>
        part.evaluate((element, now) => {
          // A motion that ended is gone from the list, so it starts again here.
          // The page's own rule for reduced motion is `!important` too.
          element.style.setProperty("animation", "none", "important");
          element.getAnimations();
          element.style.removeProperty("animation");
          for (const motion of element.getAnimations()) {
            motion.pause();
            motion.currentTime = now;
          }
          return Number(getComputedStyle(element).opacity).toFixed(1);
        }, time);
      const customize = page.getByRole("button", { name: "Customize" });
      await expect(customize).toBeDisabled();
      expect(await at(shapes, 190)).toBe("0.0");
      expect(await at(shapes, 210)).toBe("1.0");
      const fading = shapes.locator(".motion-pulse").first();
      const weakest = reducedMotion === "reduce" ? "1.0" : "0.5";
      expect(await at(fading, 0)).toBe(weakest);
      expect(await at(fading, 1000)).toBe("1.0");
      expect(await at(fading, 2000)).toBe(weakest);
      expect(await at(fading, 5010)).toBe("1.0");

      answer();
      await shownCard(page).waitFor();
      await expect(customize).toBeEnabled();
      await expect(shapes).toHaveCount(0);
    });
  }

  test("the card keeps its drawn width beside the heading at 1024", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/create/review-template/consensus");
    await shownCard(page).waitFor();
    const card = await shownCard(page).boundingBox();

    expect(card?.x).toBe(396);
    expect(card?.width).toBe(564);
  });

  test("a card taller than the window starts at the top and scrolls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 560 });
    await page.goto("/create/review-template/consensus");
    await shownCard(page).waitFor();

    const at = await places(page);
    expect(at.cardTop).toBeGreaterThanOrEqual(at.region);
    expect(Math.abs(at.title - 183)).toBeLessThanOrEqual(1);

    const end = await scrollToEnd(page);
    expect(end.scrolled).toBeGreaterThan(50);
    expect(Math.abs(end.moved)).toBeLessThanOrEqual(1);
    expect(Math.abs(end.spaceUnderCard - 24)).toBeLessThanOrEqual(1);
  });
});
