import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashSessionToken } from "../../lib/server/hash";
import login from "../../messages/en/pages/login.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * How much room Profile's gray shapes keep for a real account. Skipped unless
 * TEST_DATABASE_URL and SESSION_SECRET are the ones the app under test runs
 * with (docs/testing-guide.md). It adds rows and removes none.
 */
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const pepper = process.env.SESSION_SECRET?.trim() ?? "";
test.skip(!databaseUrl || !pepper, "Needs the app's own test database");

const prisma = new PrismaClient({
  datasourceUrl: databaseUrl || undefined,
  log: [],
});
// Refuses before a test writes anything.
test.beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));
test.afterAll(() => prisma.$disconnect());

const TITLE = "Juniper Street Food Share";
const summary = "We grow food on a shared lot.";
/** The heading, the two section headings and the options. */
const OTHER_SHAPES = 4;

let account = { id: "", email: "" };

test.beforeEach(async ({ page }) => {
  // The limits are per network, and the tests share one.
  const part = () => Math.floor(Math.random() * 256);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
  account = await prisma.user.create({
    data: { email: `ana-${randomUUID().slice(0, 8)}@example.org` },
  });
  const token = randomUUID();
  await prisma.magicLinkToken.create({
    data: {
      email: account.email,
      nextPath: "/profile",
      tokenHash: hashSessionToken(token, pepper),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  await page.goto(`/login/confirm?token=${token}`);
  await page
    .getByRole("button", { name: login.confirmButton, exact: true })
    .click();
  await page.waitForURL("**/profile");
  await page.waitForLoadState("networkidle");
});

const addRule = (userId: string | null) =>
  prisma.publishedRule.create({
    data: { userId, title: TITLE, summary, document: { sections: [] } },
  });
const addReader = (ruleId: string) =>
  prisma.ruleStakeholder.create({
    data: { ruleId, email: account.email, userId: account.id },
  });

/** As the visit before the Rule was deleted left it. */
const rememberRule = (page: Page) =>
  page.evaluate(() => {
    const visit = JSON.parse(localStorage.getItem("profile.lastVisit")!);
    localStorage.setItem(
      "profile.lastVisit",
      JSON.stringify({ ...visit, hadRule: true }),
    );
  });

/** Opens Profile with every answer held back until the returned call. */
async function openWaiting(page: Page) {
  await page.addInitScript(() => {
    const moves = { moved: 0 };
    Object.assign(window, moves);
    // Only Chromium counts these. Elsewhere the sum stays 0.
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        (window as unknown as typeof moves).moved += (
          entry as PerformanceEntry & { value: number }
        ).value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route(
    /\/api\/(auth\/session|rules\/me|drafts\/me)$/,
    async (route) => {
      await answered;
      await route.continue();
    },
  );
  await page.goto("/profile");
  await expect(page.getByTestId("profile-shapes").first()).toBeVisible();
  // The header arrives after the page and pushes it down.
  await expect(page.getByRole("banner")).toBeVisible();
  return async () => {
    answer();
    await expect(page.getByTestId("profile-shapes")).toHaveCount(0);
  };
}

const top = async (page: Page, what: string, nth = 0) =>
  (await page.locator(what).nth(nth).boundingBox())!.y;

const HEIGHT = 900;
const BELONG_TO = "#profile-belong-to-heading";
const CARD = '[role="article"]';

const addDraft = () =>
  prisma.ruleDraft.create({
    data: {
      userId: account.id,
      payload: { title: TITLE, communityContext: summary },
    },
  });

/** `also` are more shapes and what comes in their place. */
const ACCOUNTS: Record<
  string,
  {
    shapes: number;
    cards: number;
    /** A Rule that is deleted by now. Only the browser remembers it. */
    hadRule?: boolean;
    also?: [shape: number, place: string, nth?: number][];
    add: () => Promise<unknown>;
  }
> = {
  "no Rule": { shapes: OTHER_SHAPES + 1, cards: 0, add: async () => {} },
  "no Rule any more": {
    shapes: OTHER_SHAPES + 1,
    cards: 0,
    hadRule: true,
    add: async () => {},
  },
  "only a draft": {
    shapes: OTHER_SHAPES + 1,
    cards: 1,
    add: addDraft,
  },
  // The draft comes first and has fewer links.
  "a draft and a Rule": {
    shapes: OTHER_SHAPES + 2,
    cards: 2,
    also: [[3, CARD, 1]],
    add: () => Promise.all([addDraft(), addRule(account.id)]),
  },
  "three Rules": {
    shapes: OTHER_SHAPES + 3,
    cards: 3,
    also: [[3, CARD, 1]],
    add: () => Promise.all([1, 2, 3].map(() => addRule(account.id))),
  },
  "only two Rules of others": {
    // The No Rules card, the heading of the second list and its cards.
    shapes: OTHER_SHAPES + 4,
    cards: 2,
    also: [
      [3, BELONG_TO],
      [4, CARD],
    ],
    add: () =>
      Promise.all([1, 2].map(async () => addReader((await addRule(null)).id))),
  },
  "an own Rule, also as a reader, and one of others": {
    shapes: OTHER_SHAPES + 3,
    cards: 2,
    also: [
      [3, BELONG_TO],
      [4, CARD, 1],
    ],
    add: async () => {
      await addReader((await addRule(account.id)).id);
      await addReader((await addRule(null)).id);
    },
  },
};

for (const width of [390, 768, 1024, 1280]) {
  for (const [
    name,
    { shapes, cards, hadRule = false, also = [], add },
  ] of Object.entries(ACCOUNTS)) {
    test(`keeps the room for an account with ${name} at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: HEIGHT });
      await add();
      if (hadRule) await rememberRule(page);
      const show = await openWaiting(page);
      const shape = '[data-testid="profile-shapes"]';
      await expect(page.locator(shape)).toHaveCount(shapes);
      // The title's second row goes once the browser has been asked.
      if (hadRule) {
        await expect(page.locator(shape).first().locator("> *")).toHaveCount(1);
      }
      const before = [
        await top(page, shape, 1),
        await top(page, shape, shapes - 2),
        await top(page, "footer"),
      ];
      for (const [nth] of also) before.push(await top(page, shape, nth));

      await show();
      await expect(page.getByRole("article")).toHaveCount(cards);
      const after = [
        await top(page, "#profile-rules-heading"),
        await top(page, "#profile-options-heading"),
        await top(page, "footer"),
      ];
      for (const [, place, nth] of also)
        after.push(await top(page, place, nth));
      // Nobody sees a move that begins and ends below the window.
      const seen = after.filter((y, i) => Math.min(y, before[i]) < HEIGHT);
      expect(seen.length).toBeGreaterThanOrEqual(2);
      after.forEach((y, i) => {
        if (Math.min(y, before[i]) < HEIGHT) {
          expect(Math.abs(y - before[i])).toBeLessThanOrEqual(2);
        }
      });
      expect(
        await page.evaluate(
          () => (window as unknown as { moved: number }).moved,
        ),
      ).toBeLessThan(0.1);
    });
  }
}

for (const width of [1024, 1280]) {
  for (const own of [6, 1]) {
    test(`stops at four cards, which fill a tall window at ${width}, ${own} of six one's own`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1440 });
      for (let i = 0; i < own; i++) await addRule(account.id);
      for (let i = own; i < 6; i++) await addReader((await addRule(null)).id);
      const show = await openWaiting(page);
      // Rules of others have a heading of their own.
      await expect(page.getByTestId("profile-shapes")).toHaveCount(
        OTHER_SHAPES + 4 + (own < 6 ? 1 : 0),
      );
      expect(await top(page, "footer")).toBeGreaterThanOrEqual(1440);
      await show();
      await expect(page.getByRole("article")).toHaveCount(6);
      expect(await top(page, "footer")).toBeGreaterThanOrEqual(1440);
    });
  }
}
