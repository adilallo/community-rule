import { expect, test, type Page } from "@playwright/test";
import { recordPaintedTops } from "./helpers";

/** Where things stand after a press while creating a Rule, and what a slow press says. */
async function open(
  page: Page,
  step: string,
  width: number,
  height: number,
  answers: object = {},
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    (draft) => {
      if (!localStorage.getItem("create-flow-anonymous"))
        localStorage.setItem("create-flow-anonymous", draft);
    },
    JSON.stringify({
      title: "Fern Street Garden",
      communityContext: "We grow food together.",
      communityLocation: "Boulder, Colorado",
      ...answers,
    }),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

const ANSWERED = {
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedMaturityIds: ["growthStage"],
};

const scrolledTo = (page: Page) =>
  page.evaluate(() => [
    window.scrollY,
    ...[
      "[data-create-flow-main]",
      "[data-create-flow-keep-place-scroll]",
      "[data-create-flow-rule-column]",
    ].map((box) => document.querySelector(box)?.scrollTop ?? 0),
  ]);

/** The page glides, so it is read once two readings in a row are the same. */
async function standsStill(page: Page) {
  let before = "";
  await expect(async () => {
    const now = JSON.stringify(await scrolledTo(page));
    const isSame = now === before;
    before = now;
    expect(isSame).toBe(true);
  }).toPass({ intervals: [150] });
}

for (const [width, height] of [
  [390, 844],
  [1280, 800],
]) {
  test(`Back from the step after comes back to the same place at ${width}`, async ({
    page,
  }) => {
    await open(page, "membership-methods", width, height, {
      selectedMembershipMethodIds: ["open-admission"],
    });
    await button(page, /^See all/).click();
    const card = page.locator("[data-card-id]").last();
    await expect(button(page, "Search")).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    await standsStill(page);
    const before = (await card.boundingBox())!.y;
    const cardId = await card.getAttribute("data-card-id");
    expect(Math.max(...(await scrolledTo(page)))).toBeGreaterThan(0);

    await button(page, "Confirm").click();
    await expect(page).toHaveURL(/decision-approaches/);
    // The card is only on the first step, so its first top is the first frame.
    const paintedTops = await recordPaintedTops(
      page,
      `[data-card-id="${cardId}"]`,
      { mayBeMissing: true },
    );
    await button(page, "Back").click();
    await expect(page).toHaveURL(/membership-methods/);
    await expect(card).toBeVisible();
    const tops = await paintedTops();
    expect(tops.length).toBeGreaterThan(5);
    for (const top of tops) expect(Math.abs(top - before)).toBeLessThan(1);
  });

  test(`the footer stays where it is from step to step at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-name", width, height, ANSWERED);
    const places = () =>
      page.evaluate(() => {
        const footer = [...document.querySelectorAll("footer")].at(-1)!;
        const back = [...footer.querySelectorAll("button")].find(
          ({ textContent }) => textContent?.trim() === "Back",
        )!;
        return [footer, back].map((part) => {
          const { x, y, height } = part.getBoundingClientRect();
          return [x, y, height].map(Math.round);
        });
      });
    const before = await places();
    await expect(page.locator("footer button").first()).toHaveText("Back");
    for (const [name, next] of [
      ["Confirm name", "community-structure"],
      ["Next", "community-context"],
      ["Confirm description", "community-place"],
    ]) {
      const footerTops = await recordPaintedTops(page, "footer");
      const backTops = await recordPaintedTops(page, "footer button");
      await button(page, name).click();
      await expect(page).toHaveURL(new RegExp(`/create/${next}$`));
      for (const tops of [await footerTops(), await backTops()]) {
        expect(tops.length).toBeGreaterThan(5);
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
      }
      expect(await places()).toEqual(before);
    }
  });
}

for (const [width, height] of [
  [390, 844],
  [320, 568],
]) {
  test(`Next moves to the question without an answer at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-structure", width, height, {
      selectedOrganizationTypeIds: ["mutualAid"],
    });
    await button(page, "Next").click();
    const error = page.getByText("Pick one to continue.").first();
    await expect(error).toBeVisible();
    await standsStill(page);
    const words = (await error.boundingBox())!;
    const footer = (await page.locator("footer").last().boundingBox())!;
    expect(words.y).toBeGreaterThan(0);
    expect(words.y + words.height).toBeLessThanOrEqual(footer.y);
    await expect(
      page
        .getByRole("radiogroup", {
          name: "How long your community has existed",
        })
        .locator(":focus"),
    ).toHaveCount(1);
  });
}

/**
 * Per painted frame until read: how far the heading is from the top, and each
 * question and the end of its choices from the heading, which stays the same
 * while the page glides.
 */
async function recordQuestions(page: Page) {
  const frames = await page.evaluateHandle(() => {
    const seen: { heading: number; questions: number[]; choices: number[] }[] =
      [];
    const topOf = (box: Element) => box.getBoundingClientRect().top;
    const onFrame = () => {
      const heading = document.querySelector("main h1")!;
      // It measures as the last step before the paint, see recordPaintedTops.
      const beforePaint = new IntersectionObserver(() => {
        const title = topOf(heading);
        const boxes = [...document.querySelectorAll("main fieldset")];
        seen.push({
          heading: title,
          questions: boxes.map((box) => topOf(box) - title),
          choices: boxes.map(
            (box) =>
              [...box.querySelectorAll("button")]
                .at(-1)!
                .getBoundingClientRect().bottom - title,
          ),
        });
        beforePaint.disconnect();
      });
      beforePaint.observe(heading);
      requestAnimationFrame(onFrame);
    };
    onFrame();
    return seen;
  });
  return () => frames.jsonValue();
}

const KIND = "What kind of community are you, mainly?";
const HOW_LONG = "How long your community has existed";
/** The line of the red words and the gap above it. */
const RED_WORDS = 22;

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ]) {
    for (const [question, place, answers] of [
      [KIND, 0, { ...ANSWERED, selectedOrganizationTypeIds: [] }],
      [HOW_LONG, 3, { ...ANSWERED, selectedMaturityIds: [] }],
    ] as const) {
      test(`the red words move only what is under them at ${width}, ${reducedMotion}: ${question}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion });
        await open(page, "community-structure", width, height, answers);
        const frames = await recordQuestions(page);
        await expect
          .poll(async () => (await frames()).length)
          .toBeGreaterThan(2);
        await button(page, "Next").click();
        const error = page.getByText("Pick one to continue.");
        await expect(error).toHaveCount(1);
        await expect(error).toBeVisible();
        await expect(
          page.getByRole("radiogroup", { name: question }).getByRole("alert"),
        ).toHaveCount(1);
        await standsStill(page);
        const [first, ...rest] = await frames();
        expect(first.questions).toHaveLength(4);
        expect(rest.length).toBeGreaterThan(5);
        // From 640 the whole step fits, so the heading stays as well.
        if (width >= 640)
          for (const { heading } of rest)
            expect(Math.abs(heading - first.heading)).toBeLessThan(1);
        for (const part of ["questions", "choices"] as const)
          for (let i = 0; i < 4; i++) {
            const moves = rest.map((frame) => frame[part][i] - first[part][i]);
            const start = moves.findIndex((move) => Math.abs(move) >= 1);
            if (i <= place) {
              expect(start, `${part} ${i} stay`).toBe(-1);
              continue;
            }
            // In one frame, and it stays there until the end.
            expect(start, `${part} ${i} move`).toBeGreaterThan(-1);
            for (const move of moves.slice(start))
              expect(Math.abs(move - RED_WORDS)).toBeLessThan(1);
          }
      });
    }
  }
}

for (const step of ["community-structure", "community-size"]) {
  test(`${step} fits at 1280 with and without the red words`, async ({
    page,
  }) => {
    await open(page, step, 1280, 800);
    const scrolls = () =>
      page.evaluate(() =>
        ["[data-create-flow-main]", "[data-create-flow-keep-place-scroll]"].map(
          (selector) => {
            const box = document.querySelector(selector)!;
            return box.scrollHeight - box.clientHeight;
          },
        ),
      );
    expect(Math.max(...(await scrolls()))).toBeLessThanOrEqual(0);
    await page.locator("footer").last().getByRole("button").last().click();
    await expect(page.getByText("Pick one to continue.").first()).toBeVisible();
    expect(Math.max(...(await scrolls()))).toBeLessThanOrEqual(0);
  });
}

for (const [width, height] of [
  [390, 844],
  [320, 568],
]) {
  test(`the size step has no room for its red words before the press at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-size", width, height);
    const last = (await page.getByRole("radio").last().boundingBox())!;
    const step = await page.evaluate(() => {
      const main = document.querySelector("[data-create-flow-main]")!;
      return main.getBoundingClientRect().top + main.scrollHeight;
    });
    const footer = (await page.locator("footer").last().boundingBox())!;
    const end = last.y + last.height;
    // Either it fits, or only the 20 under a question come after the last answer.
    expect(step <= footer.y + 1 || step - end <= 21).toBe(true);
  });
}

test("Next moves nothing when the open question already shows", async ({
  page,
}) => {
  await open(page, "community-size", 1280, 800);
  const before = await scrolledTo(page);
  const title = await page.getByRole("heading", { level: 1 }).boundingBox();
  await button(page, "Confirm size").click();
  await expect(page.getByText("Pick one to continue.").first()).toBeVisible();
  await standsStill(page);
  expect(await scrolledTo(page)).toEqual(before);
  expect(await page.getByRole("heading", { level: 1 }).boundingBox()).toEqual(
    title,
  );
});

test("the button says Opening while the next step is slow to come", async ({
  page,
}) => {
  await open(page, "community-name", 1280, 800);
  await page.route(/_rsc=/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  const confirm = button(page, "Confirm name");
  const { width } = (await confirm.boundingBox())!;
  await confirm.click();
  const opening = page.locator("footer").getByRole("button", {
    name: "Opening",
  });
  await expect(opening).toBeVisible();
  await expect(page).toHaveURL(/community-name/);
  expect((await opening.boundingBox())!.width).toBeCloseTo(width, 0);
  await expect(page).toHaveURL(/community-structure/);
  await expect(opening).toHaveCount(0);
});
