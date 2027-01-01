import { test, expect, type Page } from "@playwright/test";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
import { TEAM_RULE_SECTIONS, TEAM_RULE_TITLE } from "../../lib/create/teamRule";
import { USE_CASE_DETAIL_SLUGS } from "../../lib/useCaseSyntheticPost";
import { doubleText, stubDestructiveApis } from "./helpers";

const BODY = "We look after one another. ".repeat(14).trim();
const LONG_NAME = "How we share the kitchen and the van on Juniper Street";
/** A section the community added itself comes after the four questions. */
const NAMES = [
  "Values",
  "Communication",
  "Decision-making",
  "Conflict management",
  LONG_NAME,
];

const rule = (names: string[]) => ({
  id: "11111111-2222-4333-8444-555555555555",
  title: "Juniper Street Food Share",
  summary: "Neighbors on Juniper Street who cook and share food twice a week.",
  document: {
    sections: names.map((categoryName, index) => ({
      categoryName,
      entries:
        index === names.length - 1
          ? [{ title: "Repair", body: "We talk first." }]
          : [1, 2, 3].map((number) => ({
              title: `Agreement ${number}`,
              body: BODY,
            })),
    })),
  },
});

const RULE_SECTIONS = [
  "Values",
  "Communication",
  "Membership",
  "Decision-making",
  "Conflict management",
];

const TEAM_SECTIONS = TEAM_RULE_SECTIONS.map(
  ({ categoryName }) => categoryName,
);

/** A Rule from a template, which Review can open to read. */
const DRAFT = buildAppliedTemplateCreateFlowState({
  slug: "consensus",
  body: null,
  mode: "customize",
  identity: { title: "Juniper Street Food Share" },
});

const PAGES: {
  path: string;
  first: string | null;
  last: string | null;
  all?: string[];
}[] = [
  { path: "/create/completed", first: NAMES[0], last: NAMES.at(-1)! },
  {
    path: "/create/read",
    first: RULE_SECTIONS[0],
    last: RULE_SECTIONS.at(-1)!,
    all: RULE_SECTIONS,
  },
  ...USE_CASE_DETAIL_SLUGS.map((slug) => ({
    path: `/use-cases/${slug}/rule`,
    first: RULE_SECTIONS[0],
    last: RULE_SECTIONS.at(-1)!,
    all: RULE_SECTIONS,
  })),
  // The team's whole Rule, which opens over Home.
  {
    path: "/",
    first: TEAM_SECTIONS[0],
    last: TEAM_SECTIONS.at(-1)!,
    all: TEAM_SECTIONS,
  },
  // These two need ENABLE_PRESS=true and ENABLE_KIT=true on the server.
  {
    path: "/press",
    first: "The release",
    last: "Writing about CommunityRule?",
  },
  { path: "/kit", first: null, last: null },
];

const bar = (page: Page) => page.getByRole("navigation", { name: "Sections" });

async function openPage(page: Page, path: string, names = NAMES) {
  await stubDestructiveApis(page);
  await page.addInitScript(
    (stored) =>
      sessionStorage.setItem(
        "createFlow.lastPublished",
        JSON.stringify(stored),
      ),
    rule(names),
  );
  if (path === "/create/read") {
    await page.addInitScript(
      (draft) => localStorage.setItem("create-flow-anonymous", draft),
      JSON.stringify(DRAFT),
    );
  }
  const response = await page.goto(path);
  test.skip(
    ["/press", "/kit"].includes(path) && response?.status() === 404,
    `${path} is switched off on this server`,
  );
  await page.locator("h1:visible").first().waitFor();
  if (path !== "/") return;
  const teamRule = page.getByRole("dialog", { name: TEAM_RULE_TITLE });
  await expect(async () => {
    await page
      .getByRole("button", { name: `Open ${TEAM_RULE_TITLE}’s Rule` })
      .click({ timeout: 1000 });
    await expect(teamRule).toBeVisible({ timeout: 1000 });
  }).toPass();
  // A dialog that is still moving in has no fixed place to measure.
  await teamRule.evaluate((dialog) =>
    Promise.all(dialog.getAnimations().map((motion) => motion.finished)),
  );
}

/** Where what scrolls around the bar begins, 0 when that is the page. */
const scrollTopEdge = (page: Page) =>
  bar(page).evaluate((element) => {
    let area = element.parentElement;
    while (area && !/auto|scroll/.test(getComputedStyle(area).overflowY)) {
      area = area.parentElement;
    }
    return !area || area === document.body || area === document.documentElement
      ? 0
      : area.getBoundingClientRect().top;
  });

/** Scrolls until the heading sits `past` pixels above where the bar sticks. */
async function scrollPast(page: Page, name: string, past: number) {
  await page
    .getByRole("heading", { level: 2, name, exact: true })
    .evaluate((heading, distance) => {
      heading.scrollIntoView({ block: "start", behavior: "instant" });
      let area = heading.parentElement;
      while (
        area &&
        !(
          area.scrollHeight > area.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(area).overflowY)
        )
      ) {
        area = area.parentElement;
      }
      const margin = parseFloat(
        getComputedStyle(heading.closest("section") ?? heading).scrollMarginTop,
      );
      (area ?? document.scrollingElement!).scrollTop += distance + margin;
    }, past);
}

test.describe("Section name menu", () => {
  for (const { path, first, last, all } of PAGES) {
    for (const [width, height] of [
      [1280, 800],
      [390, 800],
      [800, 390],
    ]) {
      test(`${path} at ${width} by ${height} names the section and jumps to another`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await openPage(page, path);
        const headings = page.locator("main h2:visible");
        const firstName =
          first ?? (await headings.first().textContent())!.trim();
        await expect(bar(page)).toHaveCount(0);

        await scrollPast(page, firstName, 130);
        const button = bar(page).getByRole("button");
        await expect(button).toHaveText(firstName);
        const strip = (await bar(page).boundingBox())!;
        expect(strip.height).toBe(48);
        expect(strip.y).toBeCloseTo(await scrollTopEdge(page), 0);

        await button.click();
        await expect(button).toHaveAttribute("aria-expanded", "true");
        const menu = page.getByRole("menu", { name: "Sections" });
        const box = (await menu.boundingBox())!;
        expect(box.width).toBe(width < 640 ? 280 : 264);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y + box.height).toBeLessThanOrEqual(height);
        expect(
          await menu.evaluate(
            (element, y) => {
              const { left, right } = element.getBoundingClientRect();
              return [left + 1, right - 1].every((x) =>
                element.contains(document.elementFromPoint(x, y)),
              );
            },
            box.y + box.height / 2,
          ),
          "both sides of the menu are drawn",
        ).toBe(true);
        const rows = menu.getByRole("menuitemradio");
        await expect(rows.first()).toBeChecked();
        await expect(rows.first()).toBeFocused();
        if (all) await expect(rows).toHaveText(all);
        for (const row of await rows.all()) {
          expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        }

        await page.keyboard.press("End");
        const lastName = last ?? (await rows.last().textContent())!.trim();
        await expect(rows.last()).toBeFocused();
        await page.keyboard.press("Enter");

        await expect(menu).toHaveCount(0);
        const heading = page.getByRole("heading", {
          level: 2,
          name: lastName,
          exact: true,
        });
        await expect(heading).toBeFocused();
        await expect(button).toHaveText(lastName);
        const under = (await bar(page).boundingBox())!;
        expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(
          under.y + under.height,
        );
        await expect(heading).toBeInViewport();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          ),
        ).toBeLessThanOrEqual(0);
      });
    }
  }

  test("Escape and a press outside close the menu and give the name focus back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPage(page, "/create/completed");
    await scrollPast(page, NAMES[0], 130);
    const button = bar(page).getByRole("button");
    const menu = page.getByRole("menu", { name: "Sections" });

    await button.click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();

    await button.click();
    await page.mouse.click(200, 700);
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("a section's own name opens the menu, above it when there is no room below", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPage(page, "/create/completed");
    const heading = page.getByRole("heading", { name: NAMES[1], exact: true });
    await heading.evaluate((element) =>
      element.scrollIntoView({ block: "end", behavior: "instant" }),
    );
    await heading.getByRole("button").click();

    const menu = page.getByRole("menu", { name: "Sections" });
    await expect(
      menu.getByRole("menuitemradio", { name: NAMES[1] }),
    ).toBeChecked();
    const box = (await menu.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(
      (await heading.boundingBox())!.y,
    );
  });

  test("a long name wraps in its row and a long menu scrolls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    const many = [
      ...NAMES,
      ...Array.from({ length: 12 }, (_, index) => `Our section ${index + 1}`),
    ];
    await openPage(page, "/create/completed", many);
    await scrollPast(page, NAMES[0], 130);
    await bar(page).getByRole("button").click();

    const rows = page.getByRole("menuitemradio");
    await expect(rows).toHaveCount(many.length);
    const long = rows.filter({ hasText: LONG_NAME });
    expect((await long.boundingBox())!.height).toBeGreaterThan(48);
    expect(
      await long.evaluate((row) => row.scrollWidth - row.clientWidth),
    ).toBe(0);
    await expect(rows.last()).not.toBeInViewport();
    await page.keyboard.press("End");
    await expect(rows.last()).toBeInViewport({ ratio: 1 });
  });

  for (const width of [320, 390]) {
    test(`the menu stays inside a screen ${width} wide, also with text at twice its size`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openPage(page, "/create/completed");
      await scrollPast(page, NAMES[0], 130);
      await bar(page).getByRole("button").click();
      const menu = page.getByRole("menu", { name: "Sections" });

      for (const text of ["normal", "twice"]) {
        if (text === "twice") await doubleText(bar(page));
        const box = (await menu.boundingBox())!;
        expect(box.width, text).toBe(280);
        expect(box.x, text).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, text).toBeLessThanOrEqual(width);
        for (const row of await menu.getByRole("menuitemradio").all()) {
          expect(
            await row.evaluate((el) => el.scrollWidth - el.clientWidth),
            text,
          ).toBe(0);
        }
      }
    });
  }

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`the chosen section's line turns black for a moment (motion: ${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize({ width: 1280, height: 800 });
      await openPage(page, "/create/completed");
      await scrollPast(page, NAMES[0], 130);
      await bar(page).getByRole("button").click();

      const colors = await page
        .getByRole("menuitemradio", { name: NAMES[2] })
        .evaluate((row, index) => {
          const line = document.querySelectorAll("[data-section-line]")[index];
          const color = () => getComputedStyle(line).backgroundColor;
          const before = color();
          (row as HTMLElement).click();
          return new Promise<{ before: string; at: string[] }>((resolve) => {
            requestAnimationFrame(() => {
              const [flash] = line.getAnimations();
              if (!flash) return resolve({ before, at: [] });
              flash.pause();
              const at = [0, 399, 500].map((time) => {
                flash.currentTime = time;
                return color();
              });
              flash.finish();
              resolve({ before, at: [...at, color()] });
            });
          });
        }, 2);

      if (reducedMotion === "reduce") {
        expect(colors.at).toEqual([]);
        return;
      }
      const black = "rgb(0, 0, 0)";
      expect(colors.before).not.toBe(black);
      expect(colors.at.slice(0, 2)).toEqual([black, black]);
      expect([black, colors.before]).not.toContain(colors.at[2]);
      expect(colors.at[3]).toBe(colors.before);
    });
  }

  test("the bar and the arrows do not print", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPage(page, "/create/completed");
    await scrollPast(page, NAMES[0], 130);
    await expect(bar(page)).toBeVisible();

    await page.emulateMedia({ media: "print" });

    await expect(bar(page)).toBeHidden();
    const heading = page.getByRole("heading", { name: NAMES[1], exact: true });
    await expect(heading).toBeVisible();
    await expect(heading.locator("svg")).toBeHidden();
  });
});
