import { expect, test, type Locator, type Page } from "@playwright/test";
import logo from "../../messages/en/components/logoUpload.json";
import { baseline, recordPaintedTops } from "./helpers";

/**
 * Where the title of each step starts, from the top of the screen. It is the
 * same in every window of a width and with larger text, and nothing a person
 * does on a step moves it. What stands under it is in `wizard-centering`,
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
const LIBRARIES = [
  "communication-methods",
  "membership-methods",
  "decision-approaches",
  "conflict-management",
];
const OTHER_PAGES = [
  "templates",
  "review-template/consensus",
  "review-template/no-such-template",
];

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

/** The page for an unknown template has only a message, which starts there too. */
const titleOf = (page: Page, path: string) =>
  path.endsWith("no-such-template")
    ? page.getByRole("main").getByRole("alert")
    : page.locator("main h1");

async function open(page: Page, path: string, draft: object = DRAFT) {
  await page.addInitScript((stored) => {
    if (!localStorage.getItem("create-flow-anonymous"))
      localStorage.setItem("create-flow-anonymous", stored);
  }, JSON.stringify(draft));
  await page.goto(`/create/${path}`);
  await settled(page, titleOf(page, path));
}

const topOf = async (title: Locator) =>
  Math.round((await title.boundingBox())!.y);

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
  test(`every title starts at its height at ${width} by ${height}, text at ${text} percent`, async ({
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
      await read(
        path,
        titleOf(page, path),
        path === "informational" && width >= 1024
          ? high(width)
          : standard(width),
      );
    }
    for (const step of LIBRARIES) {
      await open(page, step);
      await button(page, /^See all/).click();
      await expect(button(page, "Search")).toBeVisible();
      await read(`${step}, all`, titleOf(page, step), high(width));
    }
    expect(found).toEqual(wanted);
  });
}

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1280, 800],
] as const) {
  test(`no title moves on Next or Back at ${width}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await open(page, STEPS[0][0]);

    const expectStill = async (name: string | RegExp, next: string) => {
      const paintedTops = await recordPaintedTops(page, "main h1", {
        mayBeMissing: true,
      });
      await button(page, name).click();
      await expect(page).toHaveURL(new RegExp(`/create/${next}$`));
      await settled(page, titleOf(page, next));
      const tops = await paintedTops();
      expect(tops.length).toBeGreaterThan(5);
      expect(
        // A title that leaves the page between the look and the paint reads 0.
        tops.filter((top) => top && Math.abs(top - standard(width)) > 1),
        `on the way to ${next}`,
      ).toEqual([]);
    };
    for (const [index, [, forward]] of STEPS.entries()) {
      if (forward) await expectStill(forward, STEPS[index + 1]![0]);
    }
    for (const [step] of STEPS.slice(0, -1).reverse()) {
      await expectStill("Back", step);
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
] as const) {
  for (const { what, step, draft = NO_ANSWERS, from = 0, act } of ACTIONS) {
    if (width < from) continue;
    test(`${what} moves no title at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, step, draft);
      const paintedTops = await recordPaintedTops(page, "main h1");
      await act(page);
      const tops = await paintedTops();
      expect(tops.length).toBeGreaterThan(5);
      expect(tops.filter((top) => Math.abs(top - standard(width)) > 1)).toEqual(
        [],
      );
    });
  }
}

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
] as const) {
  for (const [step, words] of [
    ["community-structure", "p:not(.sr-only)"],
    ["community-size", "[role=radio]"],
    ["setup-questions", "label > span:last-child"],
  ] as const) {
    test(`the first words beside the title on ${step} stand on its line at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, step);
      const first = page
        .locator(`main [data-create-flow-keep-place-scroll] ${words}`)
        .first();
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
  const lines = await titleOf(page, "community-structure").evaluate(
    (heading) => {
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
    },
  );
  expect(lines).toEqual(["What kind of community", "is this?"]);
});
