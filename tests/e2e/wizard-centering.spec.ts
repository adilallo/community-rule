import { expect, test, type Locator, type Page } from "@playwright/test";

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
      const { borderBottomWidth, backgroundColor } = getComputedStyle(el);
      return (
        !el.children.length ||
        borderBottomWidth !== "0px" ||
        backgroundColor !== "rgba(0, 0, 0, 0)"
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
    await open(page, step, width, height);
    const { above, below } = await spaces(page);
    expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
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
    above: options.y - (title.y + title.height),
    below: main.y + main.height - (options.y + options.height),
  };
}

for (const [width, height, top, fits] of [
  [390, 844, 93, false],
  [639, 1000, 93, true],
  [640, 900, 115, true],
  [640, 640, 115, false],
  [768, 1024, 115, true],
  [1023, 768, 115, true],
] as const) {
  test(`the values title starts at ${top} at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height);
    const before = await valuesPlaces(page);
    expect(before.title).toBe(top);
    if (fits)
      expect(Math.abs(before.above - before.below)).toBeLessThanOrEqual(1);
    else expect(Math.round(before.above)).toBe(36);

    const expectStill = async () => {
      const now = await valuesPlaces(page);
      expect(now.title).toBe(top);
      expect(Math.abs(now.above - before.above)).toBeLessThan(0.1);
    };
    await button(page, "Search").click();
    await page.getByRole("searchbox").fill("rest");
    await expect(button(page, "Empathy")).toHaveCount(0);
    await expectStill();
    await page.getByRole("searchbox").fill("zzz");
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

for (const [width, top] of [
  [390, 93],
  [639, 93],
  [640, 115],
  [768, 115],
  [1023, 115],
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
    const { title, above } = await valuesPlaces(page);
    expect(title).toBe(top);
    expect(Math.round(above)).toBe(36);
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

for (const [step, width, height] of [
  ["core-values", 1280, 460],
  ["confirm-stakeholders", 1280, 800],
] as const) {
  test(`the title on ${step} starts at the top at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, step, width, height);
    const { top } = await edges(page.getByRole("main"));
    expect(Math.round((await edges(heading(page))).top - top)).toBe(28);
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
