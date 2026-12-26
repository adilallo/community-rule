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
  return { top: box.y, middle: box.y + box.height / 2 };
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
      expect(Math.round((await edges(part)).top - top)).toBe(18);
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

for (const width of [360, 375, 390, 768, 1280]) {
  test(`the Invite buttons share one row at ${width}`, async ({ page }) => {
    await open(page, "confirm-stakeholders", width, 844);
    const boxes = await Promise.all(
      ["Back", "Finish without inviting", "Send invitations"].map(
        async (name) =>
          (await page
            .getByRole("button", { name, exact: true })
            .boundingBox())!,
      ),
    );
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
