import { expect, test, type Locator, type Page } from "@playwright/test";
import logo from "../../messages/en/components/logoUpload.json";
import placeCopy from "../../messages/en/create/community/communityPlace.json";
import save from "../../messages/en/create/community/communitySave.json";
import { baseline, recordPaintedTops } from "./helpers";

/**
 * Where the title of each step starts, from the top of the screen. A question
 * stands in the middle between the two bars. Every other title has one height
 * for a width, also in a short window and with larger text, and so has a
 * question too long for the middle. Nothing a person does on a step moves its
 * title. What stands beside and under it is in `wizard-centering`,
 * `deck-layout` and `final-review-layout`.
 */
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  communityLocation: "Boulder, Colorado",
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedMaturityIds: ["growthStage"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  setupTraits: { risky: true },
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  selectedCommunicationMethodIds: ["signal"],
  selectedMembershipMethodIds: ["open-admission"],
  selectedDecisionApproachIds: ["lazy-consensus"],
  selectedConflictManagementIds: ["conflict-ladder"],
  // Without words in each pick, Continue on final review stays off.
  coreValueDetailsByChipId: {
    ecology: { meaning: "We mend the soil.", signals: "Bare beds." },
  },
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "",
      codeOfConduct: "",
    },
  },
  membershipMethodDetailsById: {
    "open-admission": {
      eligibility: "Anyone who shares the work.",
      joiningProcess: "",
      expectations: "",
    },
  },
  decisionApproachDetailsById: {
    "lazy-consensus": {
      corePrinciple: "Silence is assent.",
      applicableScope: [],
      selectedApplicableScope: [],
      stepByStepInstructions: "",
      objectionsDeadlocks: "",
    },
  },
  conflictManagementDetailsById: {
    "conflict-ladder": {
      corePrinciple: "Start small.",
      applicableScope: [],
      selectedApplicableScope: [],
      processProtocol: "",
      restorationFallbacks: "",
    },
  },
};

/** The steps in order, with the footer button that goes on to the next. */
const STEPS = [
  ["community-name", "Confirm name"],
  ["community-structure", "Next"],
  ["community-context", "Confirm description"],
  ["community-place", /^(Confirm place|Skip)$/],
  ["community-size", "Confirm size"],
  ["setup-questions", "Continue"],
  ["community-upload", /^(Continue|Skip)$/],
  ["community-save", "Skip"],
  ["review", "Write your Rule"],
  ["core-values", "Confirm values"],
  ["communication-methods", "Confirm"],
  ["membership-methods", "Confirm"],
  ["decision-approaches", "Confirm"],
  ["conflict-management", "Confirm"],
  ["final-review", "Continue"],
  ["confirm-stakeholders", null],
] as const;
const QUESTIONS: readonly string[] = [
  "community-name",
  "community-structure",
  "community-context",
  "community-place",
  "community-size",
  "setup-questions",
  "community-upload",
  "community-save",
];
const LIBRARIES = [
  "communication-methods",
  "membership-methods",
  "decision-approaches",
  "conflict-management",
];
const OTHER_PAGES = ["templates", "review-template/consensus"];

const standard = (width: number) =>
  width < 640 ? 93 : width < 1024 ? 208 : 183;
/** A library that shows every agreement, and the intro from 1024. */
const high = (width: number) => (width < 640 ? 93 : 115);

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

async function settled(page: Page, title: Locator) {
  await page.waitForLoadState("networkidle");
  await expect(title).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const titleOf = (page: Page) => page.locator("main h1");

async function open(page: Page, path: string, draft: object = DRAFT) {
  await page.addInitScript((stored) => {
    if (!localStorage.getItem("create-flow-anonymous"))
      localStorage.setItem("create-flow-anonymous", stored);
  }, JSON.stringify(draft));
  await page.goto(`/create/${path}`);
  await settled(page, titleOf(page));
}

const topOf = async (title: Locator) =>
  Math.round((await title.boundingBox())!.y);

/** What a question needs above and below it to stand in the middle. */
const LEAST_SPACE = 20;

/**
 * The room between the bars and the height of the question in it, from the title
 * to the last line. What takes no height is left out, such as an error. So are
 * the places under the field, which take height once a short window has opened.
 */
const sizeOf = (page: Page) =>
  page.getByRole("main").evaluate((main, places) => {
    const takesNoHeight = (part: Element) => {
      for (
        let box = part.parentElement;
        box && box !== main;
        box = box.parentElement
      )
        if (
          getComputedStyle(box).display !== "contents" &&
          box.getBoundingClientRect().height <= 1
        )
          return true;
      return false;
    };
    const ends = [...main.querySelectorAll("*")]
      .filter((part) => {
        const { height } = part.getBoundingClientRect();
        if (
          height <= 1 ||
          part.closest(`.sr-only, [role=group][aria-label="${places}"]`) ||
          takesNoHeight(part)
        )
          return false;
        const style = getComputedStyle(part);
        const clear = "rgba(0, 0, 0, 0)";
        return (
          !part.children.length ||
          style.backgroundColor !== clear ||
          style.borderBottomWidth !== "0px" ||
          (style.outlineStyle !== "none" && style.outlineColor !== clear)
        );
      })
      .map((part) => part.getBoundingClientRect().bottom);
    if (!ends.length) throw new Error("No part of the step has a height.");
    const { top } = main.getBoundingClientRect();
    const footer = document.querySelector("footer")!.getBoundingClientRect();
    return {
      top,
      // A short window scrolls as one page, and `main` is as long as the step.
      room: window.innerHeight - footer.height - top,
      length:
        Math.max(...ends) -
        main.querySelector("h1")!.getBoundingClientRect().top,
    };
  }, placeCopy.matchesLabel);

/**
 * Where the title of a question belongs: as far under the top bar as its last
 * line is above the footer, or at the height of the other titles when that
 * leaves too little space.
 */
async function placeOfQuestion(page: Page, width: number) {
  const { top, room, length } = await sizeOf(page);
  const space = (room - length) / 2;
  return space < LEAST_SPACE ? standard(width) : top + space;
}

/** The height `title` belongs at on a step that opens as it is. */
const placeOn = (page: Page, step: string, width: number) =>
  QUESTIONS.includes(step)
    ? placeOfQuestion(page, width)
    : Promise.resolve(standard(width));

/**
 * Doubles the text and leaves everything else its size. The focus goes first:
 * Safari scrolls a focused field back into view when the text above it grows,
 * which nobody sees whose text was large from the start.
 */
const doubleText = (page: Page) =>
  page.getByRole("main").evaluate((main) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const all = [...main.querySelectorAll<HTMLElement>("*")];
    const sizes = all.map((element) => {
      const { fontSize, lineHeight } = getComputedStyle(element);
      return [parseFloat(fontSize), parseFloat(lineHeight)];
    });
    all.forEach((element, index) => {
      element.style.fontSize = `${sizes[index]![0]! * 2}px`;
      element.style.lineHeight = `${sizes[index]![1]! * 2}px`;
    });
  });

for (const { width, height, text } of [
  { width: 390, height: 844, text: 100 },
  { width: 768, height: 1024, text: 100 },
  { width: 1280, height: 800, text: 100 },
  { width: 390, height: 400, text: 100 },
  { width: 768, height: 440, text: 100 },
  { width: 1024, height: 440, text: 100 },
  { width: 1280, height: 560, text: 100 },
  { width: 390, height: 844, text: 200 },
  { width: 768, height: 1024, text: 200 },
  { width: 1280, height: 800, text: 200 },
]) {
  test(`every title starts where it belongs at ${width} by ${height}, text at ${text} percent`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    const found: Record<string, number> = {};
    const wanted: Record<string, number> = {};
    const read = async (name: string, title: Locator, height: number) => {
      if (text === 200) await doubleText(page);
      found[name] = await topOf(title);
      wanted[name] = height;
    };

    for (const path of [
      "informational",
      ...STEPS.map(([step]) => step),
      ...OTHER_PAGES,
    ]) {
      await open(page, path);
      if (QUESTIONS.includes(path)) {
        if (text === 200) {
          await doubleText(page);
          // The place is kept until the window changes, also from larger text.
          await page.evaluate(() => window.dispatchEvent(new Event("resize")));
        }
        const place = await placeOfQuestion(page, width);
        const { y } = (await titleOf(page).boundingBox())!;
        // Half a pixel off makes the spaces above and below differ by one.
        // Soft, so one wrong step does not hide the ones after it.
        expect.soft(Math.abs(y - place), path).toBeLessThanOrEqual(0.5);
        continue;
      }
      await read(
        path,
        titleOf(page),
        path === "informational" && width >= 1024
          ? high(width)
          : standard(width),
      );
    }
    for (const step of LIBRARIES) {
      await open(page, step);
      await button(page, /^See all/).click();
      await expect(button(page, "Search")).toBeVisible();
      await read(`${step}, all`, titleOf(page), high(width));
    }
    expect(found).toEqual(wanted);
  });
}

/**
 * From the designs. They draw the logo step, and size on a phone, 2 to 4 above
 * the middle; the middle wins. Setup from 640 is not here: the designs draw its
 * answers taller than they are, so their middle is another.
 */
for (const [step, width, height, top] of [
  ["community-name", 390, 844, 309],
  ["community-name", 768, 1024, 422],
  ["community-name", 1280, 800, 310],
  ["community-upload", 390, 844, 263],
  ["community-upload", 768, 1024, 368],
  ["community-upload", 1280, 800, 256],
  ["community-size", 390, 844, 267],
  ["community-size", 1280, 800, 305],
  // Too long for the middle.
  ["setup-questions", 390, 844, 93],
  ["community-structure", 390, 844, 93],
  ["final-review", 390, 844, 93],
] as const) {
  test(`the title on ${step} starts at ${top} at ${width} by ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page, step);
    const { y } = (await titleOf(page).boundingBox())!;
    expect(Math.abs(y - top)).toBeLessThanOrEqual(4);
  });
}

/** From the first paint on. Every other part keeps its size. */
const LARGE_TEXT = `
  main h1 { font-size: 56px !important; line-height: 72px !important }
  @media (min-width: 640px) {
    main h1 { font-size: 72px !important; line-height: 88px !important } }
  main :is(p, label, legend, button, input, textarea) {
    font-size: 32px !important; line-height: 40px !important }
`;

for (const [width, height] of [
  [390, 844],
  // Too short for a pinned footer.
  [844, 390],
  [768, 1024],
  [1280, 800],
] as const) {
  for (const text of [100, 200]) {
    test(`no question jumps as it opens with slow fonts at ${width}, text at ${text} percent`, async ({
      page,
    }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      await page.route("**/*.woff2", async (route) => {
        await new Promise((done) => setTimeout(done, 1_500));
        await route.continue();
      });
      await page.addInitScript(
        ({ styles, draft }) => {
          localStorage.setItem("create-flow-anonymous", draft);
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(styles);
          document.adoptedStyleSheets = [sheet];
          const tops: number[] = [];
          const scrolled = () => {
            let sum = 0;
            let box = document.querySelector("main h1")?.parentElement;
            for (; box; box = box.parentElement) sum += box.scrollTop;
            return sum;
          };
          Object.assign(window, { titleTops: tops, scrolled });
          const onFrame = () => {
            const title = document.querySelector("main h1");
            // It measures as the last step before the paint, see recordPaintedTops.
            const beforePaint = new IntersectionObserver(([entry]) => {
              const { top } = entry!.boundingClientRect;
              // A title that leaves the page between the look and the paint
              // reads 0.
              if (top) tops.push(top + scrolled());
              beforePaint.disconnect();
            });
            if (title) beforePaint.observe(title);
            requestAnimationFrame(onFrame);
          };
          requestAnimationFrame(onFrame);
        },
        {
          styles: text === 200 ? LARGE_TEXT : "",
          draft: JSON.stringify(DRAFT),
        },
      );
      for (const step of QUESTIONS) {
        await page.goto(`/create/${step}`);
        await settled(page, titleOf(page));
        const { tops, scroll, fieldEnd, end } = await page.evaluate(() => {
          const { titleTops, scrolled } = window as unknown as {
            titleTops: number[];
            scrolled: () => number;
          };
          const bottomOf = (part: Element) =>
            part.getBoundingClientRect().bottom;
          const main = document.querySelector("main")!;
          const field = document.activeElement;
          return {
            tops: titleTops,
            scroll: scrolled(),
            fieldEnd: main.contains(field) ? bottomOf(field!) + scrolled() : 0,
            end: Math.min(
              window.innerHeight,
              bottomOf(main) + document.documentElement.scrollTop,
            ),
          };
        });
        expect(tops.length, step).toBeGreaterThan(5);
        expect(
          tops.filter((top) => Math.abs(top - tops[0]!) > 1),
          step,
        ).toEqual([]);
        // A browser scrolls to the field it opens with. That is only right for
        // a field that would otherwise start out of sight.
        if (scroll)
          expect(fieldEnd, `scrolled ${step} by ${scroll}`).toBeGreaterThan(
            end,
          );
      }
    });
  }
}

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1280, 800],
] as const) {
  test(`each title comes in at its own place on Next and Back at ${width}`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await open(page, STEPS[0][0]);
    let from = (await titleOf(page).boundingBox())!.y;

    const expectOneMove = async (name: string | RegExp, next: string) => {
      const paintedTops = await recordPaintedTops(page, "main h1", {
        mayBeMissing: true,
      });
      await button(page, name).click();
      await expect(page).toHaveURL(new RegExp(`/create/${next}$`));
      await settled(page, titleOf(page));
      const tops = await paintedTops();
      expect(tops.length).toBeGreaterThan(5);
      const to = (await titleOf(page).boundingBox())!.y;
      expect(
        Math.abs(to - (await placeOn(page, next, width))),
        next,
      ).toBeLessThanOrEqual(1);
      // A title that leaves the page between the look and the paint reads 0.
      const painted = tops.filter(Boolean);
      const isAt = (place: number) => (top: number) =>
        Math.abs(top - place) <= 1;
      const arrived = painted.findIndex((top) => !isAt(from)(top));
      expect(
        painted
          .slice(arrived < 0 ? painted.length : arrived)
          .filter((top) => !isAt(to)(top)),
        `on the way to ${next}`,
      ).toEqual([]);
      from = to;
    };
    for (const [index, [, forward]] of STEPS.entries()) {
      if (forward) await expectOneMove(forward, STEPS[index + 1]![0]);
    }
    for (const [step] of STEPS.slice(0, -1).reverse()) {
      await expectOneMove("Back", step);
    }
  });
}

const NO_ANSWERS = { title: "Fern Street Garden" };
const PICTURE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const UPLOADED = "/api/uploads/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const choose = (page: Page, name: string, mimeType: string, buffer = PICTURE) =>
  page
    .locator("main input[type=file]")
    .setInputFiles({ name, mimeType, buffer });
const shown = (page: Page, words: string) =>
  expect(page.getByText(words).filter({ visible: true }).first()).toBeVisible();
const pickFirst = async (page: Page) => {
  const chip = page.getByRole("main").getByRole("radio").first();
  await chip.click();
  await expect(chip).toBeChecked();
};

const ACTIONS: {
  what: string;
  step: string;
  draft?: object;
  from?: number;
  act: (_page: Page) => Promise<void>;
}[] = [
  {
    what: "a missing name",
    step: "community-name",
    draft: { communityContext: "We grow food together." },
    act: async (page) => {
      await button(page, "Confirm name").click();
      await shown(page, "Add your community’s name to continue.");
    },
  },
  {
    what: "a missing kind",
    step: "community-structure",
    act: async (page) => {
      await button(page, "Next").click();
      await shown(page, "Pick one to continue.");
    },
  },
  {
    what: "a missing size",
    step: "community-size",
    act: async (page) => {
      await button(page, "Confirm size").click();
      await shown(page, "Pick one to continue.");
    },
  },
  {
    what: "a wrong email address",
    step: "community-save",
    act: async (page) => {
      await page.getByRole("main").getByRole("textbox").fill("maya@example");
      await button(page, "Send the link").click();
      await shown(page, save.errorMessage);
    },
  },
  {
    what: "an email that was not sent",
    step: "community-save",
    act: async (page) => {
      await page.route("**/api/auth/magic-link/request", (route) =>
        route.fulfill({ status: 503, json: {} }),
      );
      await page
        .getByRole("main")
        .getByRole("textbox")
        .fill("maya@example.org");
      await button(page, "Send the link").click();
      await shown(page, save.sendError);
    },
  },
  {
    what: "a list of places",
    step: "community-place",
    act: async (page) => {
      await page.route("**/api/places/search", (route) =>
        route.fulfill({
          json: {
            places: ["Colorado", "Montana", "Utah"].map((state, index) => ({
              id: index + 1,
              label: `Boulder, ${state}`,
              name: "Boulder",
              county: null,
              state,
              country: "United States",
            })),
          },
        }),
      );
      await page.getByRole("main").getByRole("textbox").fill("Bou");
      await expect(button(page, "Boulder, Montana")).toBeVisible();
    },
  },
  {
    what: "a message above the footer",
    step: "community-name",
    act: async (page) => {
      await page.evaluate(() => window.dispatchEvent(new Event("offline")));
      await shown(page, "You are offline");
    },
  },
  {
    what: "a kind of their own",
    step: "community-structure",
    act: async (page) => {
      await button(page, /^Add your own/)
        .first()
        .click();
      await page.keyboard.type("Neighborhood tool library and repair shop");
      await page.keyboard.press("Enter");
      await shown(page, "Neighborhood tool library and repair shop");
    },
  },
  { what: "a picked kind", step: "community-structure", act: pickFirst },
  { what: "a picked size", step: "community-size", act: pickFirst },
  {
    what: "a ticked question",
    step: "setup-questions",
    act: async (page) => {
      const box = page.getByRole("main").getByRole("checkbox").first();
      await box.click();
      await expect(box).toBeChecked();
    },
  },
  {
    what: "a logo of the wrong kind",
    step: "community-upload",
    act: async (page) => {
      await choose(page, "notes.txt", "text/plain", Buffer.from("Notes"));
      await shown(page, "We cannot use that file. Try a JPG or PNG.");
    },
  },
  {
    what: "an uploaded logo",
    step: "community-upload",
    act: async (page) => {
      await page.route(`**${UPLOADED}`, (route) =>
        route.fulfill({ body: PICTURE, contentType: "image/png" }),
      );
      await page.route("**/api/uploads", (route) =>
        route.fulfill({
          json: {
            url: UPLOADED,
            id: UPLOADED.split("/").at(-1),
            mimeType: "image/png",
            byteLength: PICTURE.length,
          },
        }),
      );
      await choose(page, "fern.png", "image/png");
      await expect(button(page, logo.remove)).toBeVisible();
      // Remove takes no press in its first second.
      await page.waitForTimeout(1_100);
      await button(page, logo.remove).click();
      await expect(button(page, logo.remove)).toHaveCount(0);
    },
  },
  {
    what: "a search",
    step: "core-values",
    act: async (page) => {
      await button(page, "Search").click();
      await page.getByRole("searchbox").fill("rest");
      await expect(button(page, "Empathy")).toHaveCount(0);
      await page.getByRole("searchbox").fill("zzz");
      await page.keyboard.press("Escape");
      await expect(button(page, "Empathy")).toBeVisible();
    },
  },
  {
    what: "a value of their own",
    step: "core-values",
    // On a phone the page scrolls down to the new value.
    from: 640,
    act: async (page) => {
      const name = "Looking after the tools we share with each other";
      await button(page, "Write a value").click();
      await page.keyboard.type(name);
      await page.keyboard.press("Enter");
      await button(page, "Add to Rule").click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(button(page, name)).toBeVisible();
    },
  },
];

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1280, 800],
  // Here the kinds have room to spare too.
  [1280, 1400],
] as const) {
  for (const { what, step, draft = NO_ANSWERS, from = 0, act } of ACTIONS) {
    if (width < from) continue;
    test(`${what} moves no title at ${width} by ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, step, draft);
      const place = await placeOn(page, step, width);
      const paintedTops = await recordPaintedTops(page, "main h1");
      await act(page);
      const tops = await paintedTops();
      expect(tops.length).toBeGreaterThan(5);
      expect(tops.filter((top) => Math.abs(top - place) > 1)).toEqual([]);
    });
  }
}

test("a question that gets too long for the middle keeps its title and scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "community-structure", NO_ANSWERS);
  const { room, length } = await sizeOf(page);
  await page.setViewportSize({
    width: 1280,
    height: Math.ceil(800 - room + length + 2 * LEAST_SPACE),
  });
  await open(page, "community-structure", NO_ANSWERS);
  const place = await placeOfQuestion(page, 1280);
  expect(place).toBeLessThan(standard(1280));
  const step = page.locator("main [data-create-flow-keep-place-scroll]");
  const hidden = () =>
    step.evaluate((part) => part.scrollHeight - part.clientHeight);
  expect(await hidden()).toBe(0);

  const paintedTops = await recordPaintedTops(page, "main h1");
  await button(page, "Next").click();
  await shown(page, "Pick one to continue.");
  expect(await hidden()).toBeGreaterThan(0);
  await step.evaluate((part) => part.scrollTo(0, part.scrollHeight));
  const tops = await paintedTops();
  expect(tops.length).toBeGreaterThan(5);
  expect(tops.filter((top) => Math.abs(top - place) > 1)).toEqual([]);
});

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
] as const) {
  for (const [step, words] of [
    ["community-structure", "fieldset p:not(.sr-only)"],
    ["community-size", "[role=radio]"],
    ["setup-questions", "label > span:last-child"],
  ] as const) {
    test(`the first words beside the title on ${step} stand on its line at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, step);
      const first = page.locator(`main ${words}`).first();
      const title = await baseline(page.locator("main h1"));
      expect(Math.abs((await baseline(first)) - title)).toBeLessThan(1);
    });
  }
}

const FINISHED_RULE = {
  id: "11111111-2222-4333-8444-555555555555",
  title: "Juniper Street Food Share",
  summary: "Neighbors on Juniper Street who cook and share food twice a week.",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Care", body: "We look after one another." }],
      },
    ],
  },
};

/** The left half as a stop for the keyboard, which it is only while cut off. */
const headingStop = (page: Page) =>
  page
    .locator("main [role=group][tabindex]")
    .filter({ has: page.locator("h1") });

for (const step of [
  "community-structure",
  "community-size",
  "setup-questions",
]) {
  test(`the keyboard shows the whole heading of ${step} when it is cut off`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 480 });
    await open(page, step);
    await doubleText(page);
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await expect(headingStop(page)).toHaveCount(0);
    const words = page.locator("main .title-column");
    const end = async () => {
      const { y, height } = (await words.boundingBox())!;
      return y + height;
    };
    const main = (await page.getByRole("main").boundingBox())!;
    expect(await topOf(titleOf(page))).toBe(183);
    expect(await end()).toBeGreaterThan(main.y + main.height);

    await page
      .getByRole("main")
      .locator("button, input, [role=checkbox]")
      .first()
      .focus();
    await expect(async () => {
      await page.keyboard.press("PageDown");
      expect(await end()).toBeLessThanOrEqual(main.y + main.height);
    }).toPass({ timeout: 5000 });
  });
}

for (const step of [
  "core-values",
  "decision-approaches",
  "confirm-stakeholders",
]) {
  test(`the keyboard reaches the heading of ${step} only while it is cut off`, async ({
    page,
    browserName,
  }) => {
    const heading = headingStop(page);
    const saveAndExit = button(page, "Save and exit");
    const options = page.locator("main [data-create-flow-keep-place-scroll]");
    const nextControl = page
      .locator("main")
      .locator("button, input, textarea, [role=button]")
      .first();
    // Safari's Tab passes over chips and checkboxes unless Option is held.
    const option = browserName === "webkit" ? "Alt+" : "";
    const pressPastScrolling = async (key: string) => {
      await page.keyboard.press(key);
      // Firefox stops at any part that scrolls, also one with controls in it.
      if (
        browserName === "firefox" &&
        (await options.evaluateAll((halves) =>
          halves.some((half) => half === document.activeElement),
        ))
      )
        await page.keyboard.press(key);
    };
    const expectPassedBy = async () => {
      await expect(heading).toHaveCount(0);
      await saveAndExit.focus();
      await pressPastScrolling(`${option}Tab`);
      await expect(nextControl).toBeFocused();
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, step);
    await expectPassedBy();

    await page.setViewportSize({ width: 1024, height: 480 });
    await doubleText(page);
    await expect(heading).toHaveAttribute(
      "aria-label",
      (await page.locator("main h1").textContent())!,
    );
    await saveAndExit.focus();
    await page.keyboard.press("Tab");
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS("outline-style", "solid");
    await expect(heading).toHaveCSS("outline-width", "2px");
    const scrolled = () => heading.evaluate((half) => half.scrollTop);
    // Safari drops an arrow key in the first 50 ms after the focus moves, on a
    // page without any code too, so a press that did nothing is made again.
    await expect(async () => {
      await page.keyboard.press("ArrowDown");
      expect(await scrolled()).toBeGreaterThan(0);
    }).toPass({ timeout: 5000 });
    await expect(async () => {
      await page.keyboard.press("ArrowUp");
      expect(await scrolled()).toBe(0);
    }).toPass({ timeout: 5000 });
    await pressPastScrolling(`${option}Tab`);
    await expect(nextControl).toBeFocused();
    await pressPastScrolling("Shift+Tab");
    await expect(heading).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(saveAndExit).toBeFocused();

    await page.setViewportSize({ width: 1280, height: 1400 });
    await expectPassedBy();
  });
}

for (const width of [390, 768, 1280]) {
  for (const [path, words, draft] of [
    ["community-name", ["Exit"], null],
    ["community-size", ["Save and exit"], DRAFT],
    ["completed", ["Share", "Export", "Edit"], null],
  ] as const) {
    // The finished Rule's bar has no room for the logo's words on a phone.
    if (path === "completed" && width < 640) continue;

    test(`the logo's words stand on the line of ${words.join(", ")} at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript((rule) => {
        sessionStorage.setItem("createFlow.lastPublished", rule);
      }, JSON.stringify(FINISHED_RULE));
      if (draft) await open(page, path, draft);
      else {
        await page.goto(`/create/${path}`);
        await settled(page, page.locator("h1:visible").first());
      }
      const bar = page.getByRole("banner");
      const logoLine = await baseline(
        bar.getByRole("link").first().getByText("CommunityRule"),
      );
      for (const word of words) {
        const line = await baseline(bar.getByText(word, { exact: true }));
        expect(Math.abs(line - logoLine), word).toBeLessThan(1);
      }
    });
  }
}

for (const width of [320, 390, 640]) {
  test(`a long name and long answers stay inside the community card at ${width}`, async ({
    page,
  }) => {
    const typed = "Neighborhood tool library and repair cooperative";
    await page.setViewportSize({ width, height: 800 });
    await open(page, "review", {
      ...DRAFT,
      title: "The Greater Fern Street and Juniper Hill Community Gardeners",
      communityLocation:
        "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch",
      selectedOrganizationTypeIds: ["typed-kind"],
      communityStructureChipSnapshots: {
        organizationTypes: [
          { id: "typed-kind", label: typed, state: "selected" },
        ],
      },
    });
    const card = page.locator("main article");
    await expect(card.getByText(typed)).toBeVisible();
    const over = await card.evaluate((article) => {
      const { left, right } = article.getBoundingClientRect();
      return [...article.querySelectorAll("h2, p, button, button > span")]
        .filter((part) => {
          const box = part.getBoundingClientRect();
          // The label of the description is only read out on a phone.
          if (box.width <= 1) return false;
          return (
            box.left < left - 1 ||
            box.right > right + 1 ||
            (!part.matches("button") && part.scrollWidth > part.clientWidth + 1)
          );
        })
        .map((part) => part.textContent);
    });
    expect(over).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}

test("a title fills its first line before it wraps", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "community-structure");
  const lines = await titleOf(page).evaluate((heading) => {
    const found = new Map<number, string[]>();
    const text = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = text.nextNode(); node; node = text.nextNode()) {
      for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const y = Math.round(range.getBoundingClientRect().top);
        found.set(y, [...(found.get(y) ?? []), word[0]]);
      }
    }
    return [...found.values()].map((words) => words.join(" "));
  });
  expect(lines).toEqual(["What kind of community", "is this?"]);
});
