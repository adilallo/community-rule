import { PrismaClient } from "@prisma/client";
import {
  expect,
  test as base,
  type BrowserContext,
  type Page,
  type Request,
} from "@playwright/test";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import footer from "../../messages/en/create/footer.json";
import topNav from "../../messages/en/create/topNav.json";
import loginCopy from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import {
  browserDraft,
  confirmLink,
  putDraft,
  readLinkFor,
  serverLog,
} from "./helpers";

/**
 * A Rule is counted once, at the first answer. Every test counts the requests
 * that leave the browser. With TEST_DATABASE_URL and WEEKLY_COUNTS_START as the
 * app under test has them, and one worker, each also reads the weekly total.
 * That total is one number for all, so nothing else may use the app then.
 */
const ADDRESS = "**/api/create-flow/started";
const GARDEN = "Fern Street Garden";
const TENANTS = "Mill Lane Tenants";
const CLUB = "River Repair Club";
const VALUE = "Tool care";
const NAME_STEP = "/create/community-name";
/** Longer than a tab keeps the others waiting after it counted. */
const SETTLED_MS = 1500;

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const hasWeeklyTotal = Boolean(databaseUrl && process.env.WEEKLY_COUNTS_START);
const prisma = new PrismaClient({
  datasourceUrl: databaseUrl || undefined,
  log: [],
});

async function weeklyTotal(): Promise<number> {
  const { _sum } = await prisma.weeklyCount.aggregate({
    _sum: { started: true },
  });
  return _sum.started ?? 0;
}

type Starts = {
  sent: Request[];
  watch: (_context: BrowserContext) => void;
  /** Waits until no further request can follow. */
  expectTotal: (_total: number) => Promise<void>;
};

const test = base.extend<{ starts: Starts }>({
  starts: [
    async ({ context }, provide, testInfo) => {
      await context.setExtraHTTPHeaders({
        "x-forwarded-for": `e2e-${testInfo.testId}-${Date.now()}`,
      });
      const sent: Request[] = [];
      const watch = (watched: BrowserContext) =>
        void watched.on("request", (request) => {
          if (request.url().endsWith("/api/create-flow/started")) {
            sent.push(request);
          }
        });
      watch(context);
      const readsTotal = hasWeeklyTotal && testInfo.config.workers === 1;
      const before = readsTotal ? await weeklyTotal() : 0;
      await provide({
        sent,
        watch,
        expectTotal: async (total) => {
          await expect.poll(() => sent.length).toBe(total);
          await new Promise((resolve) => setTimeout(resolve, SETTLED_MS));
          expect(sent.length).toBe(total);
          if (readsTotal) expect(await weeklyTotal()).toBe(before + total);
        },
      });
    },
    { auto: true },
  ],
});

test.beforeAll(async () => {
  if (hasWeeklyTotal) {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  }
});
test.afterAll(() => prisma.$disconnect());

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

async function openNameStep(page: Page, value = "") {
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(value);
}

async function writeName(page: Page, title: string) {
  await nameBox(page).fill(title);
  await expect.poll(() => browserDraft(page)).toMatchObject({ title });
}

/** Types at a set time, by the clock both tabs share. */
const writeNameAt = (page: Page, title: string, at: number) =>
  nameBox(page).evaluate(
    (box, [value, time]) =>
      new Promise<void>((resolve) => {
        setTimeout(() => {
          Object.getOwnPropertyDescriptor(
            Object.getPrototypeOf(box),
            "value",
          )!.set!.call(box, value);
          box.dispatchEvent(new Event("input", { bubbles: true }));
          resolve();
        }, time - Date.now());
      }),
    [title, at] as const,
  );

async function writeInBothTabs(page: Page, other: Page, gapMs: number) {
  const start = Date.now() + 500;
  await Promise.all([
    writeNameAt(page, GARDEN, start),
    writeNameAt(other, TENANTS, start + gapMs),
  ]);
}

test("the first answer counts, and no answer, reload or step back after it", async ({
  page,
  starts,
}) => {
  await openNameStep(page);
  await starts.expectTotal(0);
  await nameBox(page).pressSequentially(GARDEN);
  await starts.expectTotal(1);
  expect(await browserDraft(page)).toMatchObject({
    title: GARDEN,
    startCounted: true,
  });

  const [request] = starts.sent;
  expect(request!.method()).toBe("POST");
  expect(request!.postData()).toBeNull();
  const headers = await request!.allHeaders();
  expect(headers).not.toHaveProperty("cookie");
  expect(headers).not.toHaveProperty("referer");

  await button(page, footer.confirmName).click();
  await expect(page).not.toHaveURL(new RegExp(`${NAME_STEP}$`));
  await page.goBack();
  await expect(nameBox(page)).toHaveValue(GARDEN);
  await writeName(page, TENANTS);
  await page.reload({ waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(TENANTS);
  await writeName(page, CLUB);
  await starts.expectTotal(1);
});

for (const [when, gapMs] of [
  ["at the same moment", 0],
  ["a tenth of a second apart", 100],
  ["five seconds apart", 5000],
] as const) {
  test(`two empty tabs that answer ${when} count once`, async ({
    page,
    context,
    starts,
  }) => {
    const other = await context.newPage();
    await openNameStep(page);
    await openNameStep(other);
    await writeInBothTabs(page, other, gapMs);
    await starts.expectTotal(1);
    await expect
      .poll(() => browserDraft(page))
      .toMatchObject({ startCounted: true });

    for (const tab of [page, other]) {
      await tab.bringToFront();
      await tab.reload({ waitUntil: "networkidle" });
      await writeName(tab, CLUB);
    }
    await starts.expectTotal(1);
  });
}

for (const [when, gapMs] of [
  ["a tenth of a second apart", 100],
  ["five seconds apart", 5000],
] as const) {
  test(`without Web Locks, two empty tabs that answer ${when} count once`, async ({
    page,
    context,
    starts,
  }) => {
    await context.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "locks", { value: undefined }),
    );
    const other = await context.newPage();
    await openNameStep(page);
    await openNameStep(other);
    expect(await page.evaluate(() => navigator.locks)).toBeUndefined();
    await writeInBothTabs(page, other, gapMs);
    await starts.expectTotal(1);
  });
}

test("a draft from before Rules were counted does not count", async ({
  page,
  starts,
}) => {
  await page.goto("/learn", { waitUntil: "networkidle" });
  await putDraft(page, { title: GARDEN });
  await openNameStep(page, GARDEN);
  await writeName(page, TENANTS);
  await page.reload({ waitUntil: "networkidle" });
  await writeName(page, CLUB);
  await starts.expectTotal(0);
});

test("a template counts at the first answer about the community", async ({
  page,
  starts,
}) => {
  await page.goto("/create/review-template/consensus", {
    waitUntil: "networkidle",
  });
  await button(page, "Customize").click();
  const name = page
    .getByRole("dialog")
    .getByRole("textbox", { name: /what is your community called/i });
  await expect(name).toBeVisible();
  await starts.expectTotal(0);
  await name.fill(GARDEN);
  await name.press("Enter");
  await expect(page).toHaveURL(/\/create\/core-values/);
  await starts.expectTotal(1);

  await page.reload();
  await settle(page);
  await button(page, coreValues.tools.write).click();
  await page.keyboard.type(VALUE);
  await page.keyboard.press("Enter");
  await button(page, coreValues.detailModal.addToRule).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await settle(page);
  await expect(button(page, VALUE)).toBeVisible();
  expect(await browserDraft(page)).toMatchObject({
    title: GARDEN,
    startCounted: true,
  });
  await starts.expectTotal(1);
});

for (const [name, answer] of [
  ["refused", { status: 429, json: {} }],
  ["lost", null],
] as const) {
  test(`a ${name} request is not sent again and typing goes on`, async ({
    page,
  }) => {
    let asked = 0;
    let end = () => {};
    await page.route(ADDRESS, async (route) => {
      asked += 1;
      await new Promise<void>((resolve) => (end = resolve));
      await (answer ? route.fulfill(answer) : route.abort());
    });
    await openNameStep(page);
    await nameBox(page).pressSequentially(GARDEN);
    await expect.poll(() => asked).toBe(1);
    // Still waiting for its answer.
    await expect
      .poll(() => browserDraft(page))
      .toMatchObject({ title: GARDEN, startCounted: true });
    end();
    await writeName(page, TENANTS);
    await page.reload({ waitUntil: "networkidle" });
    await writeName(page, CLUB);
    await page.waitForTimeout(SETTLED_MS);
    expect(asked).toBe(1);
  });
}

test("nothing is counted where the browser stores nothing", async ({
  page,
  starts,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await openNameStep(page);
  await nameBox(page).pressSequentially(GARDEN);
  await expect(nameBox(page)).toHaveValue(GARDEN);
  await starts.expectTotal(0);
});

/** Logs invented people in by email, so it needs a throwaway local server. */
test.describe("with an account", () => {
  test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");
  test.slow();

  let email = "";
  test.beforeEach(({ page: _page }, testInfo) => {
    const { project, line } = testInfo;
    email = `starts-${project.name}-${line}-${Date.now()}@example.org`;
  });

  async function logIn(page: Page) {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.locator('input[type="email"]').first().fill(email);
    await button(page, loginCopy.sendMagicLink).click();
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/profile/);
    await settle(page);
  }

  test("the emailed link on another device does not count again", async ({
    page,
    browser,
    starts,
  }) => {
    await openNameStep(page);
    await writeName(page, GARDEN);
    await starts.expectTotal(1);
    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    await page.locator('input[type="email"]').fill(email);
    await button(page, "Send the link").click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();

    const device = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": `e2e-other-${email}` },
    });
    try {
      starts.watch(device);
      const other = await device.newPage();
      await confirmLink(other, await readLinkFor(email));
      await expect(other).toHaveURL(/\/create\/review$/);
      await settle(other);
      await openNameStep(other, GARDEN);
      await writeName(other, TENANTS);
      await other.reload({ waitUntil: "networkidle" });
      await writeName(other, CLUB);
      await starts.expectTotal(1);
    } finally {
      await device.close();
    }
  });

  test("login and the saved draft do not count, the Rule after a deleted draft or a logout does", async ({
    page,
    starts,
  }) => {
    await openNameStep(page);
    await writeName(page, GARDEN);
    await starts.expectTotal(1);
    await logIn(page);
    await openNameStep(page, GARDEN);
    await writeName(page, TENANTS);
    await button(page, topNav.saveAndExit).click();
    await expect(page).toHaveURL(/\/profile$/);
    await settle(page);
    await button(page, `Continue ${TENANTS}`).click();
    await expect(nameBox(page)).toHaveValue(TENANTS);
    await writeName(page, CLUB);
    await button(page, topNav.saveAndExit).click();
    await expect(page).toHaveURL(/\/profile$/);
    await starts.expectTotal(1);

    await settle(page);
    await button(page, `Delete ${CLUB}`).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: profile.deleteDraftConfirmCta })
      .click();
    await expect(button(page, `Delete ${CLUB}`)).toHaveCount(0);
    await openNameStep(page);
    await writeName(page, GARDEN);
    await starts.expectTotal(2);

    await page.goto("/profile", { waitUntil: "networkidle" });
    const logOut = button(page, profile.optionLogout);
    await logOut.click();
    await expect(logOut).toHaveCount(0);
    await settle(page);
    await openNameStep(page);
    await writeName(page, TENANTS);
    await starts.expectTotal(3);
  });

  test("a finished Rule, its copy and its changes do not count, the next Rule does", async ({
    page,
    starts,
  }) => {
    /** Asked by the page itself: a request from the test has none of its cookies. */
    const read = (path: string) =>
      page.evaluate(async (from) => {
        const res = await fetch(from);
        if (!res.ok) throw new Error(`${res.status} for ${from}`);
        return res.text();
      }, path);

    await logIn(page);
    await openNameStep(page);
    await writeName(page, GARDEN);
    await starts.expectTotal(1);
    await page.goto("/learn", { waitUntil: "networkidle" });
    const counted = await browserDraft(page);
    expect(counted).toMatchObject({ startCounted: true });
    await putDraft(page, {
      ...counted,
      communityContext: "We grow food together.",
      selectedCoreValueIds: ["ecology"],
      coreValuesChipsSnapshot: [
        { id: "ecology", label: "Ecology", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
      },
    });
    await page.goto("/create/confirm-stakeholders", {
      waitUntil: "networkidle",
    });
    await settle(page);
    await button(page, "Finish without inviting").click();
    await page.waitForURL(/\/create\/completed/);
    await settle(page);

    await page.goto("/profile", { waitUntil: "networkidle" });
    await button(page, `Make a copy of ${GARDEN}`).click();
    await expect(page.getByText(profile.duplicateSuccessTitle)).toBeVisible();
    const { rules } = JSON.parse(await read("/api/rules/me")) as {
      rules: { id: string }[];
    };
    expect(rules).toHaveLength(2);
    for (const { id } of rules) {
      const rule = await read(`/api/rules/${id}`);
      expect(rule).toContain("We tend the soil.");
      expect(rule).not.toContain("startCounted");
      const file = await read(`/api/rules/${id}/export/md`);
      expect(file).toContain("We tend the soil.");
      expect(file).not.toContain("startCounted");
    }

    await page.goto(`/create/completed?ruleId=${rules[0]!.id}`, {
      waitUntil: "networkidle",
    });
    await settle(page);
    await button(page, "Edit").click();
    await page.waitForURL("**/create/edit-rule");
    await settle(page);
    await page.getByRole("button", { name: /^Edit Fern/ }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").fill(TENANTS);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() => browserDraft(page))
      .toMatchObject({ title: TENANTS });
    expect(await browserDraft(page)).not.toHaveProperty("startCounted");
    await button(page, "Save changes").click();
    await page.waitForURL("**/create/completed?ruleId=**");
    await starts.expectTotal(1);
    expect(await read(`/api/rules/${rules[0]!.id}`)).not.toContain(
      "startCounted",
    );

    await openNameStep(page);
    await writeName(page, CLUB);
    await starts.expectTotal(2);
  });
});
