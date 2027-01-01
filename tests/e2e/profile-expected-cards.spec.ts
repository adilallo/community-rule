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

const ACCOUNTS = {
  "no Rule": { cards: 1, real: 0, add: async () => {} },
  "only a draft": {
    cards: 1,
    real: 1,
    add: () =>
      prisma.ruleDraft.create({
        data: {
          userId: account.id,
          payload: { title: TITLE, communityContext: summary },
        },
      }),
  },
  "three Rules": {
    cards: 3,
    real: 3,
    add: () => Promise.all([1, 2, 3].map(() => addRule(account.id))),
  },
};

for (const width of [390, 768, 1024, 1280]) {
  for (const [name, { cards, real, add }] of Object.entries(ACCOUNTS)) {
    test(`keeps the room for an account with ${name} at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await add();
      const show = await openWaiting(page);
      const shapes = '[data-testid="profile-shapes"]';
      await expect(page.locator(shapes)).toHaveCount(OTHER_SHAPES + cards);
      const before = [
        await top(page, shapes, 1),
        await top(page, shapes, OTHER_SHAPES + cards - 2),
        await top(page, "footer"),
      ];

      await show();
      await expect(page.getByRole("article")).toHaveCount(real);
      const after = [
        await top(page, "#profile-rules-heading"),
        await top(page, "#profile-options-heading"),
        await top(page, "footer"),
      ];
      after.forEach((y, index) =>
        expect(Math.abs(y - before[index])).toBeLessThanOrEqual(2),
      );
      expect(
        await page.evaluate(
          () => (window as unknown as { moved: number }).moved,
        ),
      ).toBeLessThan(0.1);
    });
  }
}

test("counts a Rule once, and one that has no owner", async ({ page }) => {
  await addReader((await addRule(account.id)).id);
  await addReader((await addRule(null)).id);
  const show = await openWaiting(page);
  await expect(page.getByTestId("profile-shapes")).toHaveCount(
    OTHER_SHAPES + 2,
  );
  await show();
  await expect(page.getByRole("article")).toHaveCount(2);
});

for (const width of [1024, 1280]) {
  test(`stops at four cards, which fill a tall window at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1440 });
    for (let i = 0; i < 6; i++) await addRule(account.id);
    const show = await openWaiting(page);
    await expect(page.getByTestId("profile-shapes")).toHaveCount(
      OTHER_SHAPES + 4,
    );
    expect(await top(page, "footer")).toBeGreaterThanOrEqual(1440);
    await show();
    await expect(page.getByRole("article")).toHaveCount(6);
    expect(await top(page, "footer")).toBeGreaterThanOrEqual(1440);
  });
}
