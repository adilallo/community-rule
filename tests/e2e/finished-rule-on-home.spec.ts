import { randomUUID } from "node:crypto";
import {
  expect,
  test,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashRuleClaimToken, hashSessionToken } from "../../lib/server/hash";
import hero from "../../messages/en/components/heroBanner.json";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import draftHydration from "../../messages/en/create/draftHydration.json";
import topNav from "../../messages/en/create/topNav.json";
import home from "../../messages/en/pages/home.json";
import login from "../../messages/en/pages/login.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import { browserDraft, putDraft } from "./helpers";

/**
 * The ways back to a Rule finished without logging in: from Home, and from the
 * finished page in a tab that does not hold it.
 * Skipped unless TEST_DATABASE_URL and SESSION_SECRET are the ones the app
 * under test runs with (docs/testing-guide.md). It adds rows and removes only
 * its own.
 */
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const pepper = process.env.SESSION_SECRET?.trim() ?? "";
test.skip(!databaseUrl || !pepper, "Needs the app's own test database");

const prisma = new PrismaClient({
  datasourceUrl: databaseUrl || undefined,
  log: [],
});
// Refuses before a test writes or deletes anything.
test.beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));
test.afterAll(() => prisma.$disconnect());

let mark = "";
test.beforeEach(async ({ context }) => {
  mark = randomUUID().slice(0, 8);
  // Finishing is limited to 8 a minute from one address.
  const part = () => Math.floor(Math.random() * 256);
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
});
test.afterEach(async () => {
  await prisma.publishedRule.deleteMany({
    where: { title: { endsWith: mark } },
  });
  await prisma.user.deleteMany({ where: { email: `ana-${mark}@example.org` } });
});

const words = home.ruleInThisBrowser;
const openLink = (page: Page) =>
  page.getByRole("link", { name: words.openButton, exact: true });
const box = (page: Page) =>
  page
    .locator('[data-figma-node="6351:14646"]')
    .filter({ hasText: words.description });
const headline = (page: Page) =>
  page.getByRole("main").getByRole("heading", { level: 1 });
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click();

async function finishRule(page: Page, name: string) {
  const title = `${name} ${mark}`;
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, {
    title,
    communityContext: "We grow food together.",
    selectedCoreValueIds: ["ecology"],
    coreValuesChipsSnapshot: [
      { id: "ecology", label: "Ecology", state: "selected" },
    ],
  });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await press(page, "Finish without inviting");
  await page.waitForURL(/\/create\/completed$/);
  await expect.poll(() => browserDraft(page)).toBeNull();
  return title;
}

/** Straight into the database: one browser can finish only one Rule a minute. */
async function addEarlierRule(page: Page, name: string, baseURL: string) {
  const title = `${name} ${mark}`;
  const token = randomUUID();
  await prisma.publishedRule.create({
    data: {
      title,
      document: {},
      claimTokenHash: hashRuleClaimToken(token, pepper),
      createdAt: new Date(Date.now() - 3_600_000),
    },
  });
  await page.context().addCookies([
    {
      name: "cr_rule_claim",
      value: encodeURIComponent(JSON.stringify([token])),
      url: baseURL,
    },
  ]);
  return title;
}

async function expectActions(page: Page) {
  for (const name of [topNav.share, topNav.export, topNav.edit]) {
    await expect(
      page.getByRole("button", { name, exact: true }).first(),
    ).toBeVisible();
  }
}

const remove = (title: string) =>
  prisma.publishedRule.deleteMany({ where: { title } });

/** To another page and back without loading the site again. */
async function leaveHomeInApp(page: Page) {
  await page
    .getByRole("link", { name: "Learn", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL("**/learn");
  await page.waitForLoadState("networkidle");
}
async function goBackHome(page: Page) {
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
}

test("Home opens the Rule again after Done", async ({
  page,
  browser,
  baseURL,
}) => {
  const title = await finishRule(page, "Fern Street");
  await press(page, completed.done);
  await expect(page).toHaveURL(/\/$/);
  await expect(box(page)).toContainText(title);
  await expect(box(page).getByRole("button")).toHaveCount(0);

  const other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const stranger = await other.newPage();
  await stranger.goto("/", { waitUntil: "networkidle" });
  await expect(headline(stranger)).toBeVisible();
  await expect(openLink(stranger)).toHaveCount(0);
  await other.close();

  // A draft begun since then is not the finished Rule's to replace.
  await putDraft(page, { title: "Mill Lane Tenants" });
  const draft = await browserDraft(page);
  await openLink(page).click();
  await page.waitForURL("**/create/completed?ruleId=**");
  await expect(page.getByText(title).first()).toBeVisible();
  await expectActions(page);
  await page.waitForLoadState("networkidle");
  expect(await browserDraft(page)).toEqual(draft);

  await press(page, completed.done);
  await expect(page).toHaveURL(/\/$/);
  await expect(box(page)).toContainText(title);
  expect(await browserDraft(page)).toEqual(draft);
});

test("the finished page opens the Rule again in a new tab", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const title = await finishRule(page, "Fern Street");
  const none = (view: Page) =>
    view.getByRole("heading", { level: 1, name: completed.noRuleTitle });
  await putDraft(page, { title: "Mill Lane Tenants" });
  const draft = await browserDraft(page);
  const tab = await context.newPage();
  await page.close();

  // The server cannot answer at first.
  const address = "**/api/rules/in-this-browser";
  await tab.route(address, (route) => route.fulfill({ status: 503 }));
  await tab.goto("/create/completed");
  await expect(
    tab.getByRole("heading", {
      level: 1,
      name: draftHydration.ruleNotLoadedTitle,
    }),
  ).toBeVisible();
  await expect(none(tab)).toHaveCount(0);
  await tab.unroute(address);
  await press(tab, draftHydration.loadFailedRetry);
  await tab.waitForURL("**/create/completed?ruleId=**");
  await expect(tab.getByText(title).first()).toBeVisible();
  await expectActions(tab);
  await tab.waitForLoadState("networkidle");
  expect(await browserDraft(tab)).toEqual(draft);

  const other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const stranger = await other.newPage();
  await stranger.goto("/create/completed");
  await expect(none(stranger)).toBeVisible();
  await other.close();

  await remove(title);
  const last = await context.newPage();
  await last.goto("/create/completed");
  // With no Rule left, the page goes back to the draft as before.
  await last.waitForURL("**/create/informational");
  // That page adds its own step to the draft.
  expect(await browserDraft(last)).toMatchObject(draft!);
});

test("the keyboard reaches the link before the headline's buttons", async ({
  page,
  browserName,
}) => {
  await finishRule(page, "Fern Street");
  await page.goto("/", { waitUntil: "networkidle" });
  await openLink(page).focus();
  await expect(openLink(page)).toBeFocused();
  // Safari leaves links out of the Tab order unless Option is held.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: hero.createRuleCta, exact: true })
      .first(),
  ).toBeFocused();
  await openLink(page).focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/create/completed?ruleId=**");
});

test("the Rule finished last shows, then the one before it, then none", async ({
  page,
  baseURL,
}) => {
  const first = await addEarlierRule(page, "Fern Street", baseURL!);
  const last = await finishRule(page, "Oak Street");
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(box(page)).toContainText(last);

  await leaveHomeInApp(page);
  await remove(last);
  await goBackHome(page);
  await expect(box(page)).toContainText(first);
  await expect(page.getByText(last)).toHaveCount(0);

  await leaveHomeInApp(page);
  await remove(first);
  await goBackHome(page);
  await expect(openLink(page)).toHaveCount(0);
  await expect(headline(page)).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(openLink(page)).toHaveCount(0);
});

test("the box goes with a login and stays away after Log out", async ({
  page,
  context,
}) => {
  await finishRule(page, "Fern Street");
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(box(page)).toBeVisible();
  await leaveHomeInApp(page);

  const email = `ana-${mark}@example.org`;
  const token = randomUUID();
  await prisma.user.create({ data: { email } });
  await prisma.magicLinkToken.create({
    data: {
      email,
      nextPath: "/profile",
      tokenHash: hashSessionToken(token, pepper),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  const other = await context.newPage();
  await other.goto(`/login/confirm?token=${token}`);
  await press(other, login.confirmButton);
  await other.waitForURL("**/profile");
  await other.goto("/", { waitUntil: "networkidle" });
  await expect(openLink(other)).toHaveCount(0);

  await page.bringToFront();
  await goBackHome(page);
  await expect(openLink(page)).toHaveCount(0);

  const loggedOut = await other.evaluate(
    async () => (await fetch("/api/auth/logout", { method: "POST" })).ok,
  );
  expect(loggedOut).toBe(true);
  await other.goto("/", { waitUntil: "networkidle" });
  await expect(
    other.getByRole("banner").getByText("Log in").first(),
  ).toBeAttached();
  await expect(openLink(other)).toHaveCount(0);
  await other.goto("/create/completed");
  await expect(
    other.getByRole("heading", { level: 1, name: completed.noRuleTitle }),
  ).toBeVisible();
});

test("Home comes fresh each time, with the box in its first answer", async ({
  page,
}) => {
  const title = await finishRule(page, "Fern Street");
  const answers: Response[] = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname === "/") answers.push(response);
  });
  const loaded = await page.goto("/", { waitUntil: "networkidle" });
  // In the first answer, so nothing moves for it later.
  expect(await loaded!.text()).toContain(title);
  await leaveHomeInApp(page);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "CommunityRule" })
    .first()
    .click();
  await expect(box(page)).toContainText(title);
  await page.waitForLoadState("networkidle");

  const inApp = answers.filter((answer) => answer.request().headers()["rsc"]);
  expect(inApp.length).toBeGreaterThan(0);
  for (const answer of answers) {
    const stored = answer.headers()["cache-control"];
    expect(stored).toContain("private");
    expect(stored).toContain("no-store");
  }
});

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible();
  const found = await locator.boundingBox();
  if (!found) throw new Error("Not on the page");
  return { ...found, bottom: found.y + found.height };
}

async function loadHome(page: Page) {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

/** From Figma. `moves` is how much lower the headline stands than without it. */
const SIZES = [
  { width: 390, box: [350, 118], gap: 24, moves: 142 },
  { width: 768, box: [704, 88], gap: 32, moves: 120 },
  { width: 1024, box: [436, 112], moves: 0 },
  { width: 1280, box: [564, 88], moves: 0 },
];

test("the box has its size at each width and nothing jumps for it", async ({
  page,
  browser,
  baseURL,
}) => {
  const title = await finishRule(page, "Fern Street");
  const other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const plain = await other.newPage();
  await page.addInitScript(() => {
    Object.assign(window, { shift: 0 });
    // Only Chromium reports layout shifts.
    if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift"))
      return;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        (window as unknown as { shift: number }).shift += (
          entry as unknown as { value: number }
        ).value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  const near = (found: number, wanted: number, what: string) =>
    expect
      .soft(Math.abs(found - wanted), `${what} at ${found}, not ${wanted}`)
      .toBeLessThanOrEqual(1);

  // As long as a community's name can be.
  const long = `Hawthorne Lane Neighbours and Gardeners ${mark}`;
  for (const name of [title, long]) {
    await prisma.publishedRule.updateMany({
      where: { title: { endsWith: mark } },
      data: { title: name },
    });
    for (const size of SIZES) {
      const { width } = size;
      for (const view of [page, plain]) {
        await view.setViewportSize({ width, height: 900 });
        await loadHome(view);
      }
      const shown = await boxOf(box(page));
      const heading = await boxOf(headline(page));
      const without = await boxOf(headline(plain));
      const card = await boxOf(
        page.getByRole("main").getByRole("article").first(),
      );

      near(shown.width, size.box[0]!, `width at ${width}`);
      if (name === title)
        near(shown.height, size.box[1]!, `height at ${width}`);
      if (size.gap) {
        near(heading.y - shown.bottom, size.gap, `box to headline at ${width}`);
      } else {
        near(shown.y, card.y, `top of the box beside the card at ${width}`);
        expect(heading.y - shown.bottom).toBeGreaterThanOrEqual(31);
      }
      if (name === title) {
        near(heading.y - without.y, size.moves, `headline at ${width}`);
      }
      expect
        .soft(
          await page.evaluate(
            () => (window as unknown as { shift: number }).shift,
          ),
          `layout shift at ${width}`,
        )
        .toBeLessThan(0.01);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  await other.close();
});
