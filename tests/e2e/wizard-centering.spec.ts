import { expect, test, type Locator, type Page } from "@playwright/test";
import { recordPaintedTops } from "./helpers";

/** What is centered beside what on the community steps. */
async function open(
  page: Page,
  step: string,
  width: number,
  height: number,
  answers: object = {},
) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(
    (more) =>
      localStorage.setItem(
        "create-flow-anonymous",
        JSON.stringify({
          title: "Fern Street Garden",
          communityContext: "We grow food together.",
          communityLocation: "Boulder, Colorado",
          ...more,
        }),
      ),
    answers,
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const FULL_CARD = {
  communityContext: "We grow food for our street and share it. "
    .repeat(5)
    .slice(0, 200),
  selectedOrganizationTypeIds: ["nonprofit"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedMaturityIds: ["growing"],
  setupTraits: {
    network: true,
    nonvoters: true,
    employer: true,
    sponsor: true,
    records: true,
    risky: true,
  },
};

async function edges(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return {
    top: box.y,
    middle: box.y + box.height / 2,
    height: box.height,
  };
}

const heading = (page: Page) => page.locator("main .title-column");
const card = (page: Page) => page.locator("main .title-column + div");

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
  [1920, 1080],
]) {
  test(`the community card and its heading sit in the middle at ${width}`, async ({
    page,
  }) => {
    await open(page, "review", width, height);
    const { middle } = await edges(page.getByRole("main"));
    for (const part of [heading(page), card(page)])
      expect(Math.abs((await edges(part)).middle - middle)).toBeLessThan(1);
  });
}

for (const height of [540, 460]) {
  test(`both start at the top when the card does not fit in ${height}`, async ({
    page,
  }) => {
    await open(page, "review", 1280, height);
    const { top } = await edges(page.getByRole("main"));
    for (const part of [heading(page), card(page)])
      expect(Math.round((await edges(part)).top - top)).toBe(43);
  });
}

test("a card with every answer fits at 1280 by 800", async ({ page }) => {
  await open(page, "review", 1280, 800, FULL_CARD);
  await expect(
    page.getByRole("button", { name: /^Change Good to know, / }),
  ).toHaveCount(6);
  const { height } = (await page.getByRole("main").boundingBox())!;
  const box = (await card(page).boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(height);
  expect(
    await page
      .getByRole("main")
      .evaluate((el) =>
        [el, ...el.querySelectorAll("*")].some(
          (part) =>
            part.scrollHeight > part.clientHeight + 1 &&
            /auto|scroll/.test(getComputedStyle(part).overflowY),
        ),
      ),
  ).toBe(false);
});

const values = (page: Page) =>
  page.locator("main [data-create-flow-keep-place-scroll]");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

for (const [width, height, scrolls] of [
  [1024, 768, true],
  [1280, 800, false],
  [1440, 900, false],
  [1920, 1080, false],
  [1280, 560, true],
] as const) {
  test(`the values title stays in the middle at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height);
    const { middle } = await edges(page.getByRole("main"));
    const expectCentered = async () =>
      expect(
        Math.abs((await edges(heading(page))).middle - middle),
      ).toBeLessThan(1);
    await expectCentered();

    const scrolled = await values(page).evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    if (scrolls) expect(scrolled).toBeGreaterThan(0);
    await expectCentered();

    await button(page, "Search").click();
    await expectCentered();
    await page.getByRole("searchbox").fill("rest");
    await expect(button(page, "Empathy")).toHaveCount(0);
    await expectCentered();
    await page.getByRole("searchbox").fill("zzz");
    await expectCentered();
    await page.keyboard.press("Escape");
    await button(page, "Write a value").click();
    await expectCentered();
    await page.keyboard.press("Escape");

    await button(page, "Empathy").click();
    await button(page, "Add to Rule").click();
    await expect(page.getByText("1 of 6 picked")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectCentered();
  });
}

/** Where the title starts, and the space above it and under the last thing that shows. */
const spaces = (page: Page) =>
  page.getByRole("main").evaluate((main) => {
    const shows = [...main.querySelectorAll("*")].filter((el) => {
      if (el.closest(".sr-only") || el.getBoundingClientRect().height <= 1)
        return false;
      const clear = "rgba(0, 0, 0, 0)";
      const style = getComputedStyle(el);
      return (
        !el.children.length ||
        style.borderBottomWidth !== "0px" ||
        style.backgroundColor !== clear ||
        (style.outlineStyle !== "none" &&
          style.outlineWidth !== "0px" &&
          style.outlineColor !== clear)
      );
    });
    const title = main.querySelector("h1")!.getBoundingClientRect().top;
    const box = main.getBoundingClientRect();
    return {
      title,
      above: title - box.top,
      below:
        box.bottom -
        Math.max(...shows.map((el) => el.getBoundingClientRect().bottom)),
    };
  });

for (const [step, width, height] of [
  ["community-name", 390, 844],
  ["community-name", 768, 1024],
  ["community-name", 1280, 800],
  ["community-context", 390, 844],
  ["community-context", 768, 1024],
  ["community-context", 1280, 800],
  ["community-place", 390, 844],
  ["community-place", 768, 1024],
  ["community-place", 1280, 800],
  ["community-size", 390, 844],
  ["community-size", 768, 1024],
  ["community-structure", 768, 1024],
  ["community-upload", 390, 844],
  ["community-upload", 768, 1024],
  ["community-upload", 1280, 800],
] as const) {
  test(`${step} has the same space above and below at ${width} by ${height}`, async ({
    page,
  }) => {
    // A stored place puts its Keep button under the field, which is not centered.
    await open(page, step, width, height, { communityLocation: "" });
    // The place frames leave 6 more under the field from 640 up.
    const more = step === "community-place" && width >= 640 ? 6 : 0;
    const { above, below } = await spaces(page);
    expect(Math.abs(above + more - below)).toBeLessThanOrEqual(1);
  });
}

for (const [step, width, height, top] of [
  ["community-upload", 390, 844, 266],
  ["community-upload", 768, 1024, 372],
  ["community-upload", 1280, 800, 260],
  ["community-place", 390, 844, 324],
  ["community-place", 768, 1024, 435],
  ["community-place", 1280, 800, 323],
  ["community-size", 390, 844, 270],
  ["community-structure", 390, 844, 93],
  ["final-review", 390, 844, 93],
  ["community-name", 390, 300, 93],
  ["community-context", 768, 400, 115],
] as const) {
  test(`the title on ${step} starts at ${top} at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, step, width, height);
    expect(Math.abs((await spaces(page)).title - top)).toBeLessThanOrEqual(1);
  });
}

for (const step of ["community-size", "community-structure"]) {
  for (const [width, height] of [
    [1024, 768],
    [1280, 800],
  ]) {
    test(`the title and the choices on ${step} share a middle at ${width}`, async ({
      page,
    }) => {
      await open(page, step, width, height);
      const { middle } = await edges(page.getByRole("main"));
      expect(
        Math.abs((await edges(heading(page))).middle - middle),
      ).toBeLessThan(1);
    });
  }
}

for (const [width, height] of [
  [390, 844],
  [1280, 800],
]) {
  for (const [step, name, error] of [
    [
      "community-name",
      "Confirm name",
      "Add your community’s name to continue.",
    ],
    ["community-size", "Confirm size", "Pick one to continue."],
    ["community-structure", "Next", "Pick one to continue."],
  ]) {
    test(`an error on ${step} leaves the title in place at ${width}`, async ({
      page,
    }) => {
      await open(page, step, width, height, { title: "" });
      const { title } = await spaces(page);
      await button(page, name).click();
      await expect(page.getByText(error).first()).toBeVisible();
      expect(Math.abs((await spaces(page)).title - title)).toBeLessThan(1);
    });
  }

  test(`a logo of the wrong kind leaves the title in place at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-upload", width, height);
    const { title } = await spaces(page);
    await page.locator("main input[type=file]").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("notes"),
    });
    await expect(
      page.getByText("We cannot use that file. Try a JPG or PNG.").first(),
    ).toBeVisible();
    expect(Math.abs((await spaces(page)).title - title)).toBeLessThan(1);
  });
}

/** Where the letters of an element's first line stand, from the top of the screen. */
const baseline = (locator: Locator) =>
  locator.evaluate((el) => {
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0";
    const text = document
      .createTreeWalker(el, NodeFilter.SHOW_TEXT)
      .nextNode()!;
    text.parentNode!.insertBefore(mark, text);
    const { bottom } = mark.getBoundingClientRect();
    mark.remove();
    return bottom;
  });

for (const width of [390, 768, 1280]) {
  test(`each label on the community card stands on the line of its answer at ${width}`, async ({
    page,
  }) => {
    await open(page, "review", width, 900, FULL_CARD);
    const rows = card(page).getByRole("group");
    expect(await rows.count()).toBeGreaterThan(2);
    for (const row of await rows.all()) {
      const label = row.locator("> p");
      // On phones the description has no label that shows.
      if ((await edges(label)).height <= 1) continue;
      const answer = row.locator("> div button > span, > div p").first();
      expect(
        Math.abs((await baseline(label)) - (await baseline(answer))),
      ).toBeLessThan(1);
    }
  });
}

/** The heading's first line, and the values with the row above them. */
async function valuesPlaces(page: Page) {
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  const title = await box(page.getByRole("heading", { level: 1 }));
  const options = await box(values(page).locator("> div"));
  const main = await box(page.getByRole("main"));
  return {
    title: Math.round(title.y),
    above: title.y - main.y,
    gap: options.y - (title.y + title.height),
    below: main.y + main.height - (options.y + options.height),
  };
}

/** The space above the title's words that is centered with them is 4. */
const offCenter = ({ above, below }: { above: number; below: number }) =>
  Math.abs(above - 4 - below);

for (const [width, height, gap, tooLongAt] of [
  [390, 844, 24, 93],
  [639, 1000, 24, null],
  [640, 900, 32, null],
  [640, 640, 32, 115],
  [768, 1024, 32, null],
  [1023, 768, 32, null],
] as const) {
  test(`the values and their title ${tooLongAt ? `start at ${tooLongAt}` : "sit in the middle"} at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height);
    const before = await valuesPlaces(page);
    expect(Math.round(before.gap)).toBe(gap);
    if (tooLongAt) expect(before.title).toBe(tooLongAt);
    else expect(offCenter(before)).toBeLessThanOrEqual(1);

    const expectStill = async () => {
      const now = await valuesPlaces(page);
      expect(Math.abs(now.above - before.above)).toBeLessThan(0.1);
      expect(Math.abs(now.gap - before.gap)).toBeLessThan(0.1);
    };
    await button(page, "Search").click();
    await page.getByRole("searchbox").fill("rest");
    await expect(button(page, "Empathy")).toHaveCount(0);
    await expectStill();
    await page.getByRole("searchbox").fill("zzz");
    await expectStill();
    await page.keyboard.press("Escape");
    await expectStill();
    await button(page, "Write a value").click();
    await expectStill();
    await page.keyboard.press("Escape");
    await expectStill();

    await button(page, "Accessibility").click();
    await button(page, "Add to Rule").click();
    await expect(page.getByText("1 of 6 picked")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectStill();
  });
}

test("the values title starts at 244 at 768 by 1024", async ({ page }) => {
  await open(page, "core-values", 768, 1024);
  const { title } = await valuesPlaces(page);
  expect(Math.abs(title - 244)).toBeLessThanOrEqual(1);
});

for (const [width, height] of [
  [768, 1024],
  [1024, 800],
  [1280, 800],
]) {
  test(`the Undo message moves no value at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height, {
      selectedCoreValueIds: ["accessibility"],
    });
    const read = () =>
      page.evaluate(() => ({
        parts: [
          ...document.querySelectorAll("main h1, main li, footer button"),
        ].map((part) => {
          const { left, top } = part.getBoundingClientRect();
          return [left, top];
        }),
        extra: [
          document.documentElement,
          document.querySelector("[data-create-flow-main]")!,
        ].map((part) => part.scrollHeight - part.clientHeight),
      }));
    const before = await read();
    expect(before.extra).toEqual([0, 0]);

    const paintedTops = await recordPaintedTops(page, "main h1");
    await button(page, "Accessibility").click();
    await button(page, "Deselect").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByText("Accessibility was removed from your Rule."),
    ).toBeVisible();
    await expect(page.getByText("0 of 6 picked")).toBeVisible();
    const message = (await page.locator("#create-flow-notices").boundingBox())!;
    expect(message.height).toBeGreaterThan(40);
    const during = await read();
    expect(during.parts).toEqual(before.parts);
    // Below 1024 the end of the step can be scrolled out from under it.
    expect(during.extra[0]).toBe(0);
    expect(
      Math.abs(during.extra[1] - (width < 1024 ? message.height : 0)),
    ).toBeLessThanOrEqual(1);

    await button(page, "Undo").click();
    await expect(page.getByText("1 of 6 picked")).toBeVisible();
    await expect(button(page, "Accessibility")).toBeFocused();
    await expect.poll(read).toEqual(before);
    const tops = await paintedTops();
    expect(tops.length).toBeGreaterThan(20);
    expect(tops.filter((top) => Math.abs(top - tops[0]!) > 1)).toEqual([]);
  });
}

for (const [width, height] of [
  [390, 800],
  [1024, 640],
]) {
  test(`Undo brings its value back into view at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height, {
      selectedCoreValueIds: ["accessibility"],
    });
    const chip = button(page, "Accessibility");
    const last = values(page).getByRole("listitem").last();
    const deselect = async () => {
      await chip.click();
      await button(page, "Deselect").click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    };

    await deselect();
    const { top } = await edges(chip);
    await button(page, "Undo").click();
    await expect(chip).toBeFocused();
    expect(Math.abs((await edges(chip)).top - top)).toBeLessThan(1);

    await deselect();
    await last.scrollIntoViewIfNeeded();
    await expect(chip).not.toBeInViewport();
    await button(page, "Undo").press("Enter");
    await expect(chip).toBeFocused();
    await expect(button(page, "Undo")).toHaveCount(0);
    const main = (await page.getByRole("main").boundingBox())!;
    const shown = (await chip.boundingBox())!;
    // With room for the focus ring.
    expect(shown.y).toBeGreaterThanOrEqual(main.y + 4);
    expect(shown.y + shown.height).toBeLessThanOrEqual(
      main.y + main.height - 4,
    );
    await expect(page.getByText("1 of 6 picked")).toBeAttached();
  });
}

test("a new value moves the title once and never while someone types", async ({
  page,
}) => {
  await open(page, "core-values", 768, 1024);
  const before = await valuesPlaces(page);
  const expectAt = async (place: typeof before) => {
    const now = await valuesPlaces(page);
    expect(Math.abs(now.above - place.above)).toBeLessThan(0.1);
    expect(Math.abs(now.gap - place.gap)).toBeLessThan(0.1);
  };
  const rows = () =>
    values(page).evaluate((list) => {
      const tops = [...list.querySelectorAll("button")].map(
        (chip) => chip.getBoundingClientRect().top,
      );
      return new Set(tops.map(Math.round)).size;
    });

  await button(page, "Search").click();
  await page.keyboard.type("rest");
  await expectAt(before);
  await page.keyboard.press("Escape");
  await expectAt(before);

  // The last row may have room for the first name, so names are added until one
  // needs a row of its own.
  const rowsBefore = await rows();
  let after = before;
  for (const name of [
    "Looking after the tools we share with each other",
    "Looking after the rooms we share with each other",
  ]) {
    await button(page, "Write a value").click();
    await expectAt(before);
    await page.keyboard.type(name);
    await expectAt(before);
    await page.keyboard.press("Enter");
    await button(page, "Add to Rule").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(button(page, name)).toBeVisible();
    after = await valuesPlaces(page);
    if ((await rows()) > rowsBefore) break;
    await expectAt(before);
  }
  expect(await rows()).toBe(rowsBefore + 1);
  // One row is 30 with 8 above it, and half of that goes above the title.
  expect(before.above - after.above).toBeCloseTo(19, 0);
  expect(offCenter(after)).toBeLessThanOrEqual(1);

  await button(page, "Search").click();
  await page.keyboard.type("looking");
  await expect(button(page, "Empathy")).toHaveCount(0);
  await expectAt(after);
  await page.keyboard.press("Escape");
  await expectAt(after);
});

for (const step of ["core-values", "decision-approaches"]) {
  test(`${step} has no empty strip above its title at 1024 by 440`, async ({
    page,
  }) => {
    await open(page, step, 1024, 440);
    const { top } = await edges(page.getByRole("main"));
    const title = page.getByRole("heading", { level: 1 });
    expect(Math.round((await edges(title)).top - top)).toBe(28);
  });
}

for (const [width, top, gap] of [
  [390, 93, 24],
  [639, 93, 24],
  [640, 115, 32],
  [768, 115, 32],
  [1023, 115, 32],
]) {
  test(`the values title starts at ${top} with text twice as large at ${width}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, 800);
    await page.getByRole("main").evaluate((main) => {
      const sizes = [...main.querySelectorAll<HTMLElement>("*")].map(
        (el) => [el, getComputedStyle(el)] as const,
      );
      const doubled = sizes.map(
        ([el, { fontSize, lineHeight }]) =>
          [el, parseFloat(fontSize) * 2, parseFloat(lineHeight) * 2] as const,
      );
      for (const [el, size, line] of doubled) {
        el.style.fontSize = `${size}px`;
        el.style.lineHeight = `${line}px`;
      }
    });
    const places = await valuesPlaces(page);
    expect(places.title).toBe(top);
    expect(Math.round(places.gap)).toBe(gap);
    expect(
      await page
        .getByRole("main")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0);
  });
}

test("every value shows at 1280 by 800 without scrolling", async ({ page }) => {
  await open(page, "core-values", 1280, 800);
  expect(await values(page).getByRole("listitem").count()).toBeGreaterThan(73);
  const list = (await values(page).getByRole("list").boundingBox())!;
  const main = (await page.getByRole("main").boundingBox())!;
  expect(list.y + list.height).toBeLessThanOrEqual(main.y + main.height);
  expect(
    await values(page).evaluate((el) => el.scrollHeight - el.clientHeight),
  ).toBeLessThanOrEqual(0);
});

test("the title on core-values starts at the top at 1280 by 460", async ({
  page,
}) => {
  await open(page, "core-values", 1280, 460);
  const { top } = await edges(page.getByRole("main"));
  expect(Math.round((await edges(heading(page))).top - top)).toBe(28);
});

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
]) {
  test(`the Invite title and message sit in the middle at ${width}`, async ({
    page,
  }) => {
    await open(page, "confirm-stakeholders", width, height);
    const { middle } = await edges(page.getByRole("main"));
    expect(Math.abs((await edges(heading(page))).middle - middle)).toBeLessThan(
      1,
    );
  });
}

test("Get the kit stays clear of the bar at 1280 by 800", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  const kit = page
    .getByRole("main")
    .getByRole("link", { name: /get the kit/i });
  const link = (await kit.boundingBox())!;
  const main = (await page.getByRole("main").boundingBox())!;
  expect(main.y + main.height - (link.y + link.height)).toBeGreaterThanOrEqual(
    16,
  );
});

for (const width of [390, 768, 1280]) {
  test(`Add your own stands level with the kinds beside it at ${width}`, async ({
    page,
  }) => {
    await open(page, "community-structure", width, 800);
    const groups = page
      .getByRole("main")
      .locator("fieldset")
      .filter({ has: page.getByRole("button", { name: /^Add your own/ }) });
    await expect(groups).toHaveCount(2);
    for (const group of await groups.all()) {
      const add = await edges(
        group.getByRole("button", { name: /^Add your own/ }),
      );
      const last = await edges(
        group
          .getByText(/^(Other|Collective)$/)
          .last()
          .locator("xpath=ancestor-or-self::button"),
      );
      expect(add.height).toBe(last.height);
      const rows = Math.round((add.middle - last.middle) / 38);
      expect(add.middle - last.middle).toBeCloseTo(rows * 38, 1);
    }
  });
}

for (const width of [360, 375, 390, 768, 1280]) {
  test(`the Invite buttons share one row at ${width}`, async ({ page }) => {
    await open(page, "confirm-stakeholders", width, 844);
    const buttons = ["Back", "Finish without inviting", "Send invitations"].map(
      (name) => button(page, name),
    );
    const boxes = await Promise.all(
      buttons.map(async (one) => (await one.boundingBox())!),
    );
    for (const [i, one] of buttons.entries()) {
      expect(boxes[i].height).toBeCloseTo(38, 1);
      await expect(one).toHaveCSS("font-size", width < 640 ? "12px" : "14px");
    }
    const middles = boxes.map((box) => Math.round(box.y + box.height / 2));
    expect(Math.max(...middles) - Math.min(...middles)).toBeLessThanOrEqual(1);
    expect(boxes[0].x).toBeGreaterThanOrEqual(0);
    expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
    expect(boxes[2].x + boxes[2].width).toBeLessThanOrEqual(width);
  });
}

test("a values title taller than its half starts at the top and scrolls", async ({
  page,
}) => {
  await open(page, "core-values", 1024, 500);
  await page.getByRole("heading", { level: 1 }).evaluate((el) => {
    el.textContent = "Choose up to six core values ".repeat(12);
  });
  const { top } = await edges(page.getByRole("main"));
  expect(Math.round((await edges(heading(page))).top - top)).toBe(28);
  await heading(page).evaluate((el) => {
    el.parentElement!.scrollTop = el.parentElement!.scrollHeight;
  });
  const main = (await page.getByRole("main").boundingBox())!;
  const box = (await heading(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(main.y + main.height);
});

for (const width of [390, 1280]) {
  test(`each setup checkbox is centered on its words at ${width}`, async ({
    page,
  }) => {
    await open(page, "setup-questions", width, 800);
    const rows = page.locator("main label");
    await expect(rows).toHaveCount(6);
    for (const row of await rows.all()) {
      const box = await edges(row.getByRole("checkbox"));
      const words = await edges(row.locator("> span").last());
      expect(Math.abs(box.middle - words.middle)).toBeLessThan(1);
    }
  });
}
