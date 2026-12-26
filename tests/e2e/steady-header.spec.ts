import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import header from "../../messages/en/components/header.json";

/**
 * Header height, and where Home's tab ends without and with a login, counted
 * from the header's right edge.
 */
const HEADER = [
  { width: 320, height: 44, tabTop: 8, tabEnd: 95, signedInEnd: 95 },
  { width: 390, height: 44, tabTop: 8, tabEnd: 95, signedInEnd: 95 },
  { width: 430, height: 44, tabTop: 8, tabEnd: 129, signedInEnd: 129 },
  { width: 640, height: 48, tabTop: 8, tabEnd: 194, signedInEnd: 151 },
  { width: 768, height: 48, tabTop: 8, tabEnd: 194, signedInEnd: 151 },
  { width: 1024, height: 88, tabTop: 16, tabEnd: 358, signedInEnd: 281 },
  { width: 1280, height: 88, tabTop: 16, tabEnd: 358, signedInEnd: 281 },
  { width: 1440, height: 96, tabTop: 16, tabEnd: 376, signedInEnd: 285 },
  { width: 1920, height: 96, tabTop: 16, tabEnd: 376, signedInEnd: 285 },
];
const WIDEST = 1440;
const PAGES = ["/", "/learn", "/workshops", "/about", "/templates"];
const WORDS = {
  workshops: header.navigation.workshops,
  learn: header.navigation.learn,
  about: header.navigation.about,
  logIn: header.buttons.logIn,
  profile: header.buttons.profile,
  createRule: header.buttons.createRule,
};
type Word = keyof typeof WORDS;
const SIGNED_OUT: Word[] = [
  "workshops",
  "learn",
  "about",
  "logIn",
  "createRule",
];

/** The words that stand there with and without a login. */
const ALWAYS: Word[] = ["workshops", "learn", "about", "createRule"];

const word = (page: Page, name: Word) =>
  page.getByRole("banner").getByText(WORDS[name], { exact: true });

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error("Not on the page");
  return box;
}

const linkBox = (page: Page, name: string) =>
  boxOf(page.getByRole("banner").getByRole("link", { name }));

/** Where every part of the header stands, and where the page below starts. */
async function places(page: Page, words: Word[]) {
  const banner = await boxOf(page.getByRole("banner"));
  const logo = await boxOf(page.getByRole("banner").locator("img").first());
  const found: Record<string, number> = {
    "header top": banner.y,
    "header height": banner.height,
    "page start": (await boxOf(page.getByRole("main"))).y,
    "logo x": logo.x,
    "logo y": logo.y,
    "logo width": logo.width,
  };
  for (const name of words) {
    const box = await boxOf(word(page, name));
    found[`${name} x`] = box.x;
    found[`${name} y`] = box.y;
  }
  return found;
}

function expectSamePlaces(
  found: Record<string, number>,
  wanted: Record<string, number>,
  where: string,
) {
  for (const [part, at] of Object.entries(wanted)) {
    expect
      .soft(Math.abs(found[part] - at), `${part} on ${where}`)
      .toBeLessThanOrEqual(0.5);
  }
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

async function signIn(page: Page, held?: Promise<void>) {
  const replies = {
    "auth/session": { user: { id: "u1", email: "ana@example.org" } },
    "rules/me": { rules: [] },
    "drafts/me": { draft: null },
  };
  for (const [path, json] of Object.entries(replies)) {
    await page.route(`**/api/${path}`, async (route) => {
      await held;
      await route.fulfill({ json });
    });
  }
}

/** Home's tab end, counted from the header's right edge. */
async function tabEndOf(page: Page, width: number) {
  const end = await boxOf(page.locator("header [data-tab-end]:visible"));
  return (width + Math.min(width, WIDEST)) / 2 - end.x - end.width;
}

for (const { width, height, tabTop, tabEnd, signedInEnd } of HEADER) {
  test.describe(`header at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("stands still between Home and the other pages", async ({ page }) => {
      await open(page, PAGES[0]);
      const home = await places(page, SIGNED_OUT);
      expect(home["header top"]).toBe(0);
      expect(home["header height"]).toBe(height);
      expect(home["page start"]).toBe(height);

      const end = await boxOf(page.locator("header [data-tab-end]:visible"));
      expect(end.y).toBe(tabTop);
      expect(
        Math.abs((await tabEndOf(page, width)) - tabEnd),
      ).toBeLessThanOrEqual(0.5);

      for (const path of PAGES.slice(1)) {
        await open(page, path);
        expectSamePlaces(await places(page, SIGNED_OUT), home, path);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    });

    // The other tests compare the pages with each other, so they stay green
    // when all of them are wrong in the same way.
    test("has the logo at the left and the menu in the middle", async ({
      page,
    }) => {
      const side = width < 640 ? 20 : width < 1024 ? 32 : 64;
      const logoAt = (width - Math.min(width, WIDEST)) / 2 + side;
      for (const path of ["/", "/learn"]) {
        await open(page, path);
        const mark = await boxOf(page.getByRole("banner").locator("a").first());
        expect(Math.abs(mark.x - logoAt)).toBeLessThanOrEqual(0.5);
        if (width < 640) continue;

        const first = await linkBox(page, WORDS.workshops);
        const last = await linkBox(page, WORDS.about);
        const logIn = await linkBox(page, header.ariaLabels.logInToAccount);
        const before = width < 1024 ? first.x - mark.x - mark.width : first.x;
        const after = (width < 1024 ? logIn.x : width) - last.x - last.width;
        expect(before).toBeGreaterThan(0);
        expect(Math.abs(before - after)).toBeLessThanOrEqual(1);
      }
    });

    test("stands still between Home and Profile", async ({ page }) => {
      await open(page, "/");
      const signedOut = await places(page, ALWAYS);
      await signIn(page);
      await open(page, "/");
      const profile = await boxOf(word(page, "profile"));
      const about = await boxOf(word(page, "about"));
      const createRule = await boxOf(word(page, "createRule"));
      expect(profile.x).toBeGreaterThan(about.x + about.width);
      expect(profile.x + profile.width).toBeLessThan(createRule.x);
      expect(
        Math.abs((await tabEndOf(page, width)) - signedInEnd),
      ).toBeLessThanOrEqual(0.5);
      if (width >= 640) {
        const learnLink = await linkBox(page, WORDS.learn);
        const aboutLink = await linkBox(page, WORDS.about);
        const profileLink = await linkBox(page, header.ariaLabels.goToProfile);
        const between = aboutLink.x - learnLink.x - learnLink.width;
        const behind = profileLink.x - aboutLink.x - aboutLink.width;
        expect(Math.abs(behind - between)).toBeLessThanOrEqual(0.5);
      }
      const home = await places(page, ALWAYS);
      expectSamePlaces(home, signedOut, "Home, signed in");
      await open(page, "/profile");
      await expect(word(page, "logIn")).toBeHidden();
      await expect(word(page, "profile")).toBeHidden();
      expectSamePlaces(await places(page, ALWAYS), home, "/profile");
    });

    // The server answers without the login when its lookup takes too long; the
    // page then asks again.
    test("only the tab's end moves when the login arrives late", async ({
      page,
    }) => {
      let answer = () => {};
      const held = new Promise<void>((resolve) => (answer = resolve));
      await signIn(page, held);
      await open(page, "/");
      await expect(word(page, "logIn")).toBeVisible();
      const before = await places(page, ALWAYS);
      const endBefore = await tabEndOf(page, width);
      answer();
      await expect(word(page, "profile")).toBeVisible();
      expectSamePlaces(await places(page, ALWAYS), before, "Home, signed in");
      const moved = endBefore - (await tabEndOf(page, width));
      expect(Math.abs(moved - (tabEnd - signedInEnd))).toBeLessThanOrEqual(0.5);
    });

    test("is in place in the first paint", async ({ page, browser }) => {
      await open(page, "/");
      const loaded = await places(page, SIGNED_OUT);
      // Without scripts nothing can move a late header into the page.
      const noScripts = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width, height: 900 },
      });
      try {
        const first = await noScripts.newPage();
        await first.goto("/");
        expectSamePlaces(
          await places(first, SIGNED_OUT),
          loaded,
          "first paint",
        );
      } finally {
        await noScripts.close();
      }
    });

    test("does not move when the fonts arrive", async ({ page, browser }) => {
      await open(page, "/");
      const loaded = await places(page, SIGNED_OUT);
      const context = await browser.newContext({
        viewport: { width, height: 900 },
      });
      try {
        const early = await context.newPage();
        await early.route("**/*.woff2", (route) => route.abort());
        await open(early, "/");
        expectSamePlaces(await places(early, SIGNED_OUT), loaded, "no fonts");
      } finally {
        await context.close();
      }
    });

    test("keeps the pressed Create rule clear of the yellow", async ({
      page,
    }) => {
      await open(page, "/");
      const link = page
        .getByRole("banner")
        .getByRole("link", { name: header.ariaLabels.createNewRule });
      const box = await boxOf(link);
      const left = Math.max(0, Math.floor(box.x) - 40);
      const clip = {
        x: left,
        y: 0,
        width: Math.min(width - left, Math.ceil(box.width) + 80),
        height: height + 40,
      };
      const pixels = async () => {
        const picture = sharp(await page.screenshot({ clip, scale: "css" }));
        const { data, info } = await picture
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        return { data, columns: info.width };
      };

      const settled = () =>
        link.evaluate((node) =>
          Promise.all(
            node
              .getAnimations({ subtree: true })
              .map((change) => change.finished),
          ).then(() => undefined),
        );

      const atRest = await pixels();
      await link.evaluate((node) => (node.style.opacity = "0"));
      await settled();
      const without = await pixels();
      await link.evaluate((node) => (node.style.opacity = ""));
      await link.hover();
      await page.mouse.down();
      await settled();
      const pressed = await pixels();

      const { columns } = without;
      const yellow: number[][] = [];
      const outline: number[][] = [];
      for (let at = 0; at < without.data.length; at += 3) {
        const spot = [(at / 3) % columns, Math.floor(at / 3 / columns)];
        const [red, green, blue] = without.data.subarray(at, at + 3);
        if (red > 200 && green > 200 && blue < 230) yellow.push(spot);
        // Less than this is the edge of a round corner, drawn anew.
        const changed = [0, 1, 2].some(
          (part) =>
            Math.abs(atRest.data[at + part] - pressed.data[at + part]) > 60,
        );
        if (changed) outline.push(spot);
      }
      let nearest = Infinity;
      for (const [x, y] of outline) {
        for (const [toX, toY] of yellow) {
          nearest = Math.min(nearest, Math.hypot(x - toX, y - toY));
        }
      }
      expect(outline.length).toBeGreaterThan(0);
      expect(yellow.length).toBeGreaterThan(0);
      expect(nearest).toBeGreaterThanOrEqual(5);
    });
  });
}

for (const width of [320, 390]) {
  test(`every header link is 24 by 24 to a finger at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/learn", "signed in"]) {
      if (path === "signed in") {
        await signIn(page);
        await page.reload();
        await expect(word(page, "profile")).toBeVisible();
      } else {
        await open(page, path);
      }
      const links = page.getByRole("banner").getByRole("link");
      expect(await links.count()).toBe(6);
      for (const link of await links.all()) {
        const missed = await link.evaluate((node) => {
          const box = node.getBoundingClientRect();
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          return [
            [-11.5, 0],
            [11.5, 0],
            [0, -11.5],
            [0, 11.5],
          ].filter(
            ([right, down]) =>
              !node.contains(document.elementFromPoint(x + right, y + down)),
          );
        });
        expect(missed).toEqual([]);
      }
    }
  });
}

test("each word is as wide as the number kept for it", async ({ page }) => {
  const widthInEm = (name: Word) =>
    word(page, name).evaluate((node) => {
      const text = document.createRange();
      text.selectNodeContents(node);
      return (
        text.getBoundingClientRect().width /
        parseFloat(getComputedStyle(node).fontSize)
      );
    });
  const check = async (names: Word[]) => {
    for (const name of names) {
      expect
        .soft(
          Math.abs((await widthInEm(name)) - Number(header.wordWidths[name])),
          `"${WORDS[name]}" against wordWidths.${name} in header.json`,
        )
        .toBeLessThanOrEqual(0.03);
    }
  };
  await open(page, "/learn");
  await check(SIGNED_OUT);
  await signIn(page);
  await open(page, "/learn");
  await check(["profile"]);
});
