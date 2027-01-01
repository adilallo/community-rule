import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashSessionToken } from "../../lib/server/hash";
import editCopy from "../../messages/en/create/draftHydration.json";
import loginCopy from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import { browserDraft, confirmLink, putDraft } from "./helpers";

/**
 * Log out keeps answers that are only in this browser, or asks first. Skipped
 * unless TEST_DATABASE_URL and SESSION_SECRET are the ones the app under test
 * runs with (docs/testing-guide.md). It adds rows and removes none.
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

const CHOIR = "River Choir";
const GARDEN = "Fern Street Garden";
const NAME_STEP = "/create/community-name";
const question = draftQuestion.logOut;
const LIBRARY = "Hill Library";
const LIBRARY_CHANGED = "Hill Library and Workshop";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });
const logOut = (page: Page) => button(page, profile.optionLogout);
const asked = (page: Page) =>
  page.getByRole("dialog").filter({ hasText: question.title });

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

/** Without the email: only one a minute goes to an address. */
async function logIn(page: Page, email: string) {
  const token = randomUUID();
  await prisma.magicLinkToken.create({
    data: {
      email,
      nextPath: "/profile",
      tokenHash: hashSessionToken(token, pepper),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  await confirmLink(page, `/login/confirm?token=${token}`);
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);
}

/** The page loads itself again after Log out, which would stop a visit begun before. */
async function expectLoggedOut(page: Page) {
  await expect(
    page.getByRole("heading", { name: profile.signInPrompt }),
  ).toBeVisible();
  await settle(page);
}

async function typeName(page: Page, name: string) {
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await settle(page);
  await nameBox(page).fill(name);
  await expect.poll(() => browserDraft(page)).toMatchObject({ title: name });
}

async function openProfile(page: Page) {
  await page.goto("/profile", { waitUntil: "networkidle" });
  await settle(page);
}

const draftsHere = (page: Page) =>
  page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([name]) => /^create-flow-anonymous(:|$)/.test(name))
      .map(([, value]) => String(JSON.parse(value).title)),
  );

let stamp = "";
test.beforeEach(async ({ context }, testInfo) => {
  stamp = `${testInfo.project.name}-${testInfo.line}-${Date.now()}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
});
const emailOf = (name: string) => `${name}-${stamp}@example.org`.toLowerCase();

for (const width of [390, 1280]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: 800 } });

    test("a name typed before Log out is there after the next login", async ({
      page,
    }) => {
      const email = emailOf(`maya${width}`);
      await logIn(page, email);
      await typeName(page, CHOIR);
      await openProfile(page);
      await expect(page.getByText(profile.draftInBrowserBadge)).toBeVisible();

      await logOut(page).click();
      await expectLoggedOut(page);
      await expect(asked(page)).toHaveCount(0);
      expect(await draftsHere(page)).toEqual([]);

      await logIn(page, email);
      await button(page, `Continue ${CHOIR}`).click();
      await expect(page).toHaveURL(/\/create\//);
      await page.goto(NAME_STEP, { waitUntil: "networkidle" });
      await expect(nameBox(page)).toHaveValue(CHOIR);
    });

    test("Log out asks when the account already has another draft", async ({
      page,
    }) => {
      const email = emailOf(`ben${width}`);
      await logIn(page, email);
      await putDraft(page, { title: GARDEN });
      await openProfile(page);
      await logOut(page).click();
      await expectLoggedOut(page);

      await typeName(page, CHOIR);
      await logIn(page, email);
      await expect(button(page, `Continue ${CHOIR}`)).toBeVisible();
      await expect(button(page, `Continue ${GARDEN}`)).toBeVisible();

      await logOut(page).click();
      await expect(asked(page)).toContainText(question.description);
      await button(page, question.keep).click();
      await expect(asked(page)).toHaveCount(0);
      expect(await draftsHere(page)).toEqual([CHOIR]);

      await logOut(page).click();
      await asked(page)
        .getByRole("button", { name: question.proceed, exact: true })
        .click();
      await expectLoggedOut(page);
      expect(await draftsHere(page)).toEqual([]);

      await logIn(page, email);
      await expect(button(page, `Continue ${GARDEN}`)).toBeVisible();
    });

    test("Log out and continue asks when the answers could not be saved", async ({
      page,
    }) => {
      await logIn(page, emailOf(`noor${width}`));
      await typeName(page, CHOIR);
      await page.route("**/api/drafts/me", (route) =>
        route.request().method() === "PUT"
          ? route.fulfill({ status: 503, json: {} })
          : route.continue(),
      );
      await page.goto(
        "/login?error=stakeholder_wrong_account&next=%2Ftemplates",
        { waitUntil: "networkidle" },
      );
      await settle(page);

      await button(page, loginCopy.logoutAndContinue).click();
      const title = page.getByRole("heading", { name: question.title });
      await expect(title).toBeVisible();
      await expect(button(page, question.keep)).toBeFocused();
      await button(page, question.keep).click();
      await expect(title).toHaveCount(0);
      expect(await draftsHere(page)).toEqual([CHOIR]);

      await button(page, loginCopy.logoutAndContinue).click();
      await button(page, question.proceed).click();
      await expect(page).toHaveURL(/\/templates$/);
      expect(await draftsHere(page)).toEqual([]);
    });
  });
}

/** Asked by the page itself: a request from the test has none of its cookies. */
const statusOf = (page: Page, method: string, path: string, body?: object) =>
  page.evaluate(
    async ([how, to, what]) => {
      const sent = what
        ? { body: what, headers: { "content-type": "application/json" } }
        : {};
      return (await fetch(to, { method: how, ...sent })).status;
    },
    [method, path, body ? JSON.stringify(body) : ""],
  );

/** Finishes a Rule and changes its name without saving. Returns the Rule's id. */
async function startAnEdit(page: Page): Promise<string> {
  await page.goto("/learn", { waitUntil: "networkidle" });
  await putDraft(page, {
    title: LIBRARY,
    communityContext: "We lend books and tools.",
    selectedCoreValueIds: ["ecology"],
    coreValuesChipsSnapshot: [
      { id: "ecology", label: "Ecology", state: "selected" },
    ],
  });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await settle(page);
  await button(page, "Finish without inviting").click();
  await page.waitForURL(/\/create\/completed/);
  await settle(page);
  await button(page, "Edit").click();
  await page.waitForURL("**/create/edit-rule");
  await settle(page);
  await button(page, `Edit ${LIBRARY}`).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(LIBRARY_CHANGED);
  await button(page, "Save").click();
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ title: LIBRARY_CHANGED });
  return String((await browserDraft(page)).editingPublishedRuleId);
}

async function continueTheEdit(page: Page) {
  await button(page, `Continue ${LIBRARY_CHANGED}`).click();
  await page.waitForURL("**/create/edit-rule");
  await expect(
    page.getByText(editCopy.ruleClosedTitle, { exact: true }),
  ).toBeVisible();
  await expect(button(page, editCopy.ruleClosedUseForNewRule)).toBeEnabled();
}

test("changes to a deleted Rule can still become a new Rule after Keep, and after Log out", async ({
  page: first,
  context,
}) => {
  test.setTimeout(120_000);
  const email = emailOf("iris");
  await logIn(first, email);
  const ruleId = await startAnEdit(first);
  await openProfile(first);
  const another = { payload: { title: GARDEN } };
  expect(await statusOf(first, "PUT", "/api/drafts/me", another)).toBe(200);
  expect(await statusOf(first, "DELETE", `/api/rules/${ruleId}`)).toBe(200);

  // A new tab has no copy of the finished Rule.
  const page = await context.newPage();
  await first.close();
  await openProfile(page);
  await expect(page.getByText(profile.draftInBrowserBadge)).toBeVisible();
  await logOut(page).click();
  await expect(asked(page)).toContainText(question.description);
  await button(page, question.keep).click();
  await expect(asked(page)).toHaveCount(0);
  await continueTheEdit(page);

  await openProfile(page);
  expect(await statusOf(page, "DELETE", "/api/drafts/me")).toBe(200);
  await logOut(page).click();
  await expectLoggedOut(page);
  await expect(asked(page)).toHaveCount(0);
  expect(await draftsHere(page)).toEqual([]);

  await logIn(page, email);
  await continueTheEdit(page);
  await button(page, editCopy.ruleClosedUseForNewRule).click();
  await page.waitForURL("**/create/final-review");
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({
      title: LIBRARY_CHANGED,
    });
  expect(await browserDraft(page)).not.toHaveProperty("editingPublishedRuleId");
});
