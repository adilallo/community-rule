import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import header from "../../messages/en/components/header.json";

/**
 * Every place is counted from the header's right edge: where Home's tab ends,
 * where Log in or Profile ends, and, on a phone, where About ends.
 */
interface Drawn {
  width: number;
  height: number;
  side: number;
  tabTop: number;
  /** How far the logo's arrow stands above the header's middle. */
  arrowUp: number;
  tabEnd: number;
  authEnd: number;
  aboutEnd?: number;
  /** Width and height. */
  createRule: number[];
}
const PHONE = { height: 44, side: 20, tabTop: 8, arrowUp: 0 };
const TABLET = {
  height: 48,
  side: 32,
  tabTop: 8,
  arrowUp: 1.6,
  tabEnd: 194,
  authEnd: 145,
  createRule: [107, 28],
};
const DESKTOP = {
  height: 88,
  side: 64,
  tabTop: 16,
  arrowUp: 1,
  tabEnd: 358,
  authEnd: 269,
  createRule: [193, 56],
};
const WIDE = {
  height: 96,
  side: 64,
  tabTop: 16,
  arrowUp: 2.7,
  tabEnd: 376,
  authEnd: 273,
  createRule: [197, 64],
};
const SMALL = {
  ...PHONE,
  tabEnd: 95,
  authEnd: 101,
  aboutEnd: 139.9,
  createRule: [69, 24],
};
const HEADER: Drawn[] = [
  { width: 320, ...SMALL },
  { width: 390, ...SMALL },
  {
    width: 430,
    ...PHONE,
    tabEnd: 129,
    authEnd: 135,
    aboutEnd: 173.9,
    createRule: [103, 28],
  },
  { width: 640, ...TABLET },
  { width: 768, ...TABLET },
  { width: 1023, ...TABLET },
  { width: 1024, ...DESKTOP },
  { width: 1280, ...DESKTOP },
  { width: 1440, ...WIDE },
  { width: 1920, ...WIDE },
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

const createRuleLink = (page: Page) =>
  page
    .getByRole("banner")
    .getByRole("link", { name: header.ariaLabels.createNewRule });

/** Waits until a link's colors have changed. */
const settled = (link: Locator) =>
  link.evaluate((node) =>
    Promise.all(
      node.getAnimations({ subtree: true }).map((change) => change.finished),
    ).then(() => undefined),
  );

/** The line a word stands on: the foot of an empty box beside it. */
const baselineOf = (locator: Locator) =>
  locator.evaluate((node) => {
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    node.append(mark);
    const { bottom } = mark.getBoundingClientRect();
    mark.remove();
    return bottom;
  });

for (const {
  width,
  height,
  side,
  tabTop,
  arrowUp,
  tabEnd,
  authEnd,
  aboutEnd,
  createRule,
} of HEADER) {
  const rightEdge = (width + Math.min(width, WIDEST)) / 2;
  const endOf = (box: { x: number; width: number }) =>
    rightEdge - box.x - box.width;
  const near = (found: number, wanted: number, what: string) =>
    expect
      .soft(Math.abs(found - wanted), `${what} at ${found}, not ${wanted}`)
      .toBeLessThanOrEqual(0.5);
  const expectTab = async (page: Page) => {
    const end = await boxOf(page.locator("header [data-tab-end]:visible"));
    near(end.y, tabTop, "top of the tab");
    near(endOf(end), tabEnd, "end of the tab");
  };

  test.describe(`header at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("stands still between Home and the other pages", async ({ page }) => {
      await open(page, PAGES[0]);
      const home = await places(page, SIGNED_OUT);
      expect(home["header top"]).toBe(0);
      expect(home["header height"]).toBe(height);
      expect(home["page start"]).toBe(height);

      await expectTab(page);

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
    test("has every part in its own place", async ({ page }) => {
      const logoAt = width - rightEdge + side;
      for (const path of ["/", "/learn"]) {
        await open(page, path);
        const mark = await linkBox(page, "CommunityRule");
        near(mark.x, logoAt, "logo");
        const arrow = await boxOf(
          page.getByRole("banner").locator("img").first(),
        );
        near(
          arrow.y + arrow.height / 2,
          height / 2 - arrowUp,
          "middle of the arrow",
        );

        const button = await boxOf(createRuleLink(page));
        near(endOf(button), side, "end of Create rule");
        near(button.width, createRule[0], "width of Create rule");
        near(button.height, createRule[1], "height of Create rule");
        near(button.y + button.height / 2, height / 2, "middle of Create rule");

        const logIn = await linkBox(page, header.ariaLabels.logInToAccount);
        near(endOf(logIn), authEnd, "end of Log in");

        const first = await linkBox(page, WORDS.workshops);
        const middle = await linkBox(page, WORDS.learn);
        const last = await linkBox(page, WORDS.about);
        near(last.y + last.height / 2, height / 2, "middle of the menu");
        near(
          middle.x - first.x - first.width,
          last.x - middle.x - middle.width,
          "space after Workshops",
        );
        if (aboutEnd) {
          near(endOf(last), aboutEnd, "end of About");
          continue;
        }
        if (width >= 1024) {
          near(last.x - middle.x - middle.width, 12, "space between links");
        }
        const before = width < 1024 ? first.x - mark.x - mark.width : first.x;
        const after = (width < 1024 ? logIn.x : width) - last.x - last.width;
        expect(before).toBeGreaterThan(0);
        expect(Math.abs(before - after)).toBeLessThanOrEqual(1);
      }
    });

    test("has all its words on one line", async ({ page }) => {
      const check = async (path: string, words: Word[]) => {
        await open(page, path);
        const wanted = await baselineOf(word(page, "createRule"));
        for (const name of words) {
          near(await baselineOf(word(page, name)), wanted, `${name}, ${path}`);
        }
        if (width >= 640) {
          const logo = page.getByRole("banner").getByText("CommunityRule");
          near(await baselineOf(logo), wanted, `logo, ${path}`);
        }
      };
      await check("/", SIGNED_OUT);
      await check("/learn", SIGNED_OUT);
      await signIn(page);
      await check("/", [...ALWAYS, "profile"]);
      await check("/profile", [...ALWAYS, "profile"]);
    });

    test("puts Profile where Log in was and moves nothing else", async ({
      page,
    }) => {
      const colorOf = (name: Word) =>
        word(page, name).evaluate((node) => getComputedStyle(node).color);
      await open(page, "/");
      const signedOut = await places(page, ALWAYS);
      const logInY = (await boxOf(word(page, "logIn"))).y;
      const logInColor = await colorOf("logIn");

      await signIn(page);
      await open(page, "/");
      const link = page
        .getByRole("banner")
        .getByRole("link", { name: header.ariaLabels.goToProfile });
      const profile = await boxOf(link);
      near(endOf(profile), authEnd, "end of Profile");
      expect(await colorOf("profile")).toBe(logInColor);
      const about = await linkBox(page, WORDS.about);
      expect(profile.x).toBeGreaterThanOrEqual(about.x + about.width);
      await expectTab(page);
      // On a phone the tab reaches past the word; from a tablet up it ends
      // before it.
      if (width < 640) expect(endOf(profile)).toBeGreaterThan(tabEnd);
      else expect(rightEdge - profile.x).toBeLessThan(tabEnd);

      const home = await places(page, [...ALWAYS, "profile"]);
      near(home["profile y"], logInY, "Profile's height on the page");
      expectSamePlaces(home, signedOut, "Home, signed in");

      await open(page, "/profile");
      await expect(word(page, "logIn")).toBeHidden();
      expectSamePlaces(
        await places(page, [...ALWAYS, "profile"]),
        home,
        "/profile",
      );
      await expect(link).toHaveAttribute("aria-current", "page");
      const clear = "rgba(0, 0, 0, 0)";
      if (width < 640) await expect(link).toHaveCSS("outline-color", clear);
      else await expect(link).not.toHaveCSS("outline-color", clear);
    });

    // The server answers without the login when its lookup takes too long; the
    // page then asks again.
    test("does not move when the login arrives late", async ({ page }) => {
      let answer = () => {};
      const held = new Promise<void>((resolve) => (answer = resolve));
      await signIn(page, held);
      await open(page, "/");
      await expect(word(page, "logIn")).toBeVisible();
      const before = await places(page, ALWAYS);
      await expectTab(page);
      answer();
      await expect(word(page, "profile")).toBeVisible();
      expectSamePlaces(await places(page, ALWAYS), before, "Home, signed in");
      await expectTab(page);
    });

    test("does not move when Create rule is pointed at, focused or pressed", async ({
      page,
    }) => {
      for (const path of ["/", "/learn"]) {
        await open(page, path);
        const link = createRuleLink(page);
        const now = async () => {
          await settled(link);
          const boxes = await link.evaluate((node) =>
            [node, ...node.querySelectorAll("*")].map((part) => {
              const { x, y, width, height } = part.getBoundingClientRect();
              return [x, y, width, height];
            }),
          );
          return { boxes, ...(await places(page, SIGNED_OUT)) };
        };
        const atRest = await now();
        // After a key press the browser draws the focus ring.
        await page.keyboard.press("Tab");
        await link.focus();
        expect(await now(), `focused on ${path}`).toEqual(atRest);
        await link.hover();
        expect(await now(), `pointed at on ${path}`).toEqual(atRest);
        await page.mouse.down();
        expect(await now(), `pressed on ${path}`).toEqual(atRest);
        await page.mouse.move(1, height + 200);
        await page.mouse.up();
      }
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
      const link = createRuleLink(page);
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

      const atRest = await pixels();
      await link.evaluate((node) => (node.style.opacity = "0"));
      await settled(link);
      const without = await pixels();
      await link.evaluate((node) => (node.style.opacity = ""));
      await link.hover();
      await page.mouse.down();
      await settled(link);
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

for (const width of [320, 390, 640, 768, 1023, 1024, 1280, 1440, 1920]) {
  test(`has room for words at twice their size at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const check = async (path: string, name: "logIn" | "profile") => {
      const auth =
        header.ariaLabels[name === "logIn" ? "logInToAccount" : "goToProfile"];
      const where = `${path} with ${WORDS[name]}`;
      await open(page, path);
      const links = [WORDS.about, auth, header.ariaLabels.createNewRule];
      await expect(
        page.getByRole("banner").getByRole("link", { name: auth }),
      ).toBeVisible();
      await page.getByRole("banner").evaluate((banner) => {
        // The sizes are in px, so a larger root size alone changes nothing.
        const sizes = [...banner.querySelectorAll<HTMLElement>("*")].map(
          (element) => {
            const { fontSize, lineHeight } = getComputedStyle(element);
            return { element, fontSize, lineHeight };
          },
        );
        for (const { element, fontSize, lineHeight } of sizes) {
          element.style.fontSize = `calc(${fontSize} * 2)`;
          if (lineHeight !== "normal")
            element.style.lineHeight = `calc(${lineHeight} * 2)`;
        }
        // The text that holds the logo's line has no element of its own.
        for (const size of ["--text-label-xxs", "--text-label-m"]) {
          for (const part of [size, `${size}--line-height`]) {
            const now = getComputedStyle(banner).getPropertyValue(part);
            banner.style.setProperty(part, `calc(${now} * 2)`);
          }
        }
      });
      expect
        .soft(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `width of ${where}`,
        )
        .toBeLessThanOrEqual(width);
      const boxes = [];
      for (const name of links) boxes.push(await linkBox(page, name));
      for (const [at, box] of boxes.entries()) {
        for (const [later, next] of [...boxes.entries()].slice(at + 1)) {
          const apart =
            box.x + box.width <= next.x + 0.5 ||
            next.x + next.width <= box.x + 0.5 ||
            box.y + box.height <= next.y + 0.5 ||
            next.y + next.height <= box.y + 0.5;
          expect
            .soft(apart, `${links[at]} and ${links[later]}, ${where}`)
            .toBe(true);
        }
      }
      if (width < 640) return;
      const wanted = await baselineOf(word(page, "createRule"));
      const near = async (part: Locator, what: string) =>
        expect
          .soft(
            Math.abs((await baselineOf(part)) - wanted),
            `${what}, ${where}`,
          )
          .toBeLessThanOrEqual(0.5);
      for (const part of [...ALWAYS, name]) await near(word(page, part), part);
      const arrow = await boxOf(
        page.getByRole("banner").locator("img").first(),
      );
      const logo = page.getByRole("banner").getByText("CommunityRule");
      // Without room for both, only the arrow is left in the header.
      if ((await boxOf(logo)).y < arrow.y + arrow.height) {
        await near(logo, "logo");
      }
    };
    await check("/", "logIn");
    await check("/learn", "logIn");
    await signIn(page);
    await check("/", "profile");
    await check("/learn", "profile");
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
