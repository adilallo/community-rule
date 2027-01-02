import { expect, test, type Locator, type Page } from "@playwright/test";
import firstStep from "../../messages/en/create/community/informational.json";
import { baseline, recordPaintedTops } from "./helpers";

const kitEnabled = process.env.E2E_KIT === "true";

/**
 * What stands beside and under the title on the community and values steps. The
 * height of the title itself is in `create-title-heights`.
 */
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
  selectedCommunitySizeIds: ["sixteenToFifty"],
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

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
/** The title with the lines under it. */
const lockup = (page: Page) => page.locator("main .title-column");
const card = (page: Page) => page.locator("main article");

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
  [1920, 1080],
]) {
  test(`the community card sits in the middle at ${width}`, async ({
    page,
  }) => {
    await open(page, "review", width, height);
    const { middle } = await edges(page.getByRole("main"));
    expect(Math.abs((await edges(card(page))).middle - middle)).toBeLessThan(1);
  });
}

for (const height of [540, 460]) {
  test(`a card that does not fit in ${height} starts at the top`, async ({
    page,
  }) => {
    await open(page, "review", 1280, height);
    const { top } = await edges(page.getByRole("main"));
    expect(Math.round((await edges(card(page))).top - top)).toBe(43);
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
  test(`the values title stays where it is at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height);
    const expectStill = async () =>
      expect(Math.round((await edges(heading(page))).top)).toBe(183);
    await expectStill();

    const scrolled = await values(page).evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    if (scrolls) expect(scrolled).toBeGreaterThan(0);
    await expectStill();

    await button(page, "Search").click();
    await expectStill();
    await page.getByRole("searchbox").fill("rest");
    await expect(button(page, "Empathy")).toHaveCount(0);
    await expectStill();
    await page.getByRole("searchbox").fill("zzz");
    await expectStill();
    await page.keyboard.press("Escape");
    await button(page, "Write a value").click();
    await expectStill();
    await page.keyboard.press("Escape");

    await button(page, "Empathy").click();
    await button(page, "Add to Rule").click();
    await expect(page.getByText("1 of 6 picked")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectStill();
  });
}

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

for (const width of [390, 768, 1280]) {
  test(`what is typed above the values is 16 high and stands on the line of the count at ${width}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, 900);
    const count = page.getByText("0 of 6 picked");
    const before = await baseline(count);
    for (const [name, field] of [
      ["Search", page.getByRole("searchbox")],
      ["Write a value", page.getByRole("textbox", { name: "Name the value" })],
    ] as const) {
      await button(page, name).click();
      await field.fill("rest");
      const typed = await field.evaluate((input) => {
        const { font, fontSize, paddingTop, paddingBottom } =
          getComputedStyle(input);
        const pen = document.createElement("canvas").getContext("2d")!;
        pen.font = font;
        const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
          pen.measureText("rest");
        const { top, height } = input.getBoundingClientRect();
        const room =
          height - parseFloat(paddingTop) - parseFloat(paddingBottom);
        return {
          fontSize,
          height: input.closest("form")!.getBoundingClientRect().height,
          baseline: top + parseFloat(paddingTop) + (room + up - down) / 2,
        };
      });
      expect(typed.fontSize).toBe("16px");
      expect(typed.height).toBe(44);
      expect(await baseline(count)).toBe(before);
      expect(Math.abs(typed.baseline - before)).toBeLessThan(1);
      await page.keyboard.press("Escape");
    }
  });
}

/** Where the title is, and the space between it and the values. */
async function valuesPlaces(page: Page) {
  const { top } = await edges(heading(page));
  const words = await edges(lockup(page));
  const options = await edges(values(page).locator("> div"));
  return { title: top, gap: options.top - (words.top + words.height) };
}

for (const [width, height, gap] of [
  [390, 844, 24],
  [639, 1000, 24],
  [640, 900, 32],
  [640, 640, 32],
  [768, 1024, 32],
  [1023, 768, 32],
] as const) {
  test(`nothing moves the values or their title at ${width} by ${height}`, async ({
    page,
  }) => {
    await open(page, "core-values", width, height);
    const before = await valuesPlaces(page);
    expect(Math.round(before.gap)).toBe(gap);

    const expectStill = async () => {
      const now = await valuesPlaces(page);
      expect(Math.abs(now.title - before.title)).toBeLessThan(0.1);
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
    expect(during.extra).toEqual([0, 0]);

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

test("a new value adds a row and moves no title", async ({ page }) => {
  await open(page, "core-values", 768, 1024);
  const before = await valuesPlaces(page);
  const expectStill = async () => {
    const now = await valuesPlaces(page);
    expect(Math.abs(now.title - before.title)).toBeLessThan(0.1);
    expect(Math.abs(now.gap - before.gap)).toBeLessThan(0.1);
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
  await expectStill();
  await page.keyboard.press("Escape");
  await expectStill();

  // The last row may have room for the first name, so names are added until one
  // needs a row of its own.
  const rowsBefore = await rows();
  for (const name of [
    "Looking after the tools we share with each other",
    "Looking after the rooms we share with each other",
  ]) {
    await button(page, "Write a value").click();
    await expectStill();
    await page.keyboard.type(name);
    await expectStill();
    await page.keyboard.press("Enter");
    await button(page, "Add to Rule").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(button(page, name)).toBeVisible();
    await expectStill();
    if ((await rows()) > rowsBefore) break;
  }
  expect(await rows()).toBe(rowsBefore + 1);

  await button(page, "Search").click();
  await page.keyboard.type("looking");
  await expect(button(page, "Empathy")).toHaveCount(0);
  await expectStill();
  await page.keyboard.press("Escape");
  await expectStill();
});

for (const [width, top, gap] of [
  [390, 93, 24],
  [639, 93, 24],
  [640, 208, 32],
  [768, 208, 32],
  [1023, 208, 32],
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

const kitState = kitEnabled
  ? "stays clear of the bar"
  : "is not offered and /kit returns 404";
test(`Get the kit ${kitState} at 1280 by 800`, async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  const step = page.getByRole("main");
  await expect(
    step.getByRole("heading", { level: 1, name: firstStep.title, exact: true }),
  ).toBeVisible();
  for (const { title } of Object.values(firstStep.steps)) {
    await expect(
      step.getByRole("listitem").filter({ hasText: title }),
    ).toBeVisible();
  }

  const kit = step.getByRole("link", {
    name: firstStep.kitLinkAriaLabel,
    exact: true,
  });
  const answer = await request.get("/kit", { maxRedirects: 0 });
  if (!kitEnabled) {
    await expect(kit).toHaveCount(0);
    await expect(page.locator('a[href="/kit"]')).toHaveCount(0);
    expect(answer.status()).toBe(404);
    return;
  }
  expect(answer.status()).toBe(200);
  await expect(kit).toBeVisible();
  const link = (await kit.boundingBox())!;
  const main = (await step.boundingBox())!;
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

test("a values title taller than its half starts at its height and scrolls", async ({
  page,
}) => {
  await open(page, "core-values", 1024, 500);
  await page.getByRole("heading", { level: 1 }).evaluate((el) => {
    el.textContent = "Choose up to six core values ".repeat(12);
  });
  expect(Math.round((await edges(heading(page))).top)).toBe(183);
  await lockup(page).evaluate((el) => {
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
