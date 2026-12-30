import { expect, test, type Page } from "@playwright/test";
import header from "../../messages/en/components/header.json";
import loginCopy from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import {
  browserDraft,
  confirmLink,
  putDraft,
  readLinkFor,
  serverLog,
} from "./helpers";

/**
 * The browser keeps a draft for each account. Every test logs invented people
 * in by email, so it needs a throwaway local server.
 */
test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

const GARDEN = "Fern Street Garden";
const TENANTS = "Mill Lane Tenants";
const NAME_STEP = "/create/community-name";
const ANSWER_AFTER_MS = 2000;

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

async function logIn(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').first().fill(email);
  await button(page, loginCopy.sendMagicLink).click();
  await confirmLink(page, await readLinkFor(email));
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);
}

/** The page has time to show something before it knows who is logged in. */
async function answerSessionLate(page: Page) {
  await page.route("**/api/auth/session", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ANSWER_AFTER_MS));
    // The page can be gone by now.
    await route.continue().catch(() => {});
  });
}

/** Returns a function that says whether a painted frame had the words since. */
async function watchFor(page: Page, words: string) {
  const watch = (target: string) => {
    const seen = window as Window & { wordsSeen?: boolean };
    seen.wordsSeen = false;
    const onFrame = () => {
      const fields = document.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement
      >("input, textarea");
      seen.wordsSeen ||=
        (document.body?.innerText.includes(target) ?? false) ||
        [...fields].some((field) => field.value.includes(target));
      requestAnimationFrame(onFrame);
    };
    onFrame();
  };
  await page.addInitScript(watch, words);
  await page.evaluate(watch, words);
  return () =>
    page.evaluate(() => (window as Window & { wordsSeen?: boolean }).wordsSeen);
}

let stamp = "";
test.beforeEach(async ({ context }, testInfo) => {
  stamp = `${testInfo.project.name}-${testInfo.line}-${Date.now()}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
});
const emailOf = (name: string) => `${name}-${stamp}@example.org`.toLowerCase();

test("each account has its own draft, also after another logs out", async ({
  page,
  context,
}) => {
  await logIn(page, emailOf("maya"));
  await putDraft(page, { title: GARDEN });
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(GARDEN);
  const maya = await context.cookies();

  // With the login ended and nobody logged in, the draft goes on.
  await context.clearCookies();
  await page.reload({ waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(GARDEN);

  const ben = await context.newPage();
  await logIn(ben, emailOf("ben"));
  await answerSessionLate(ben);
  const sawGarden = await watchFor(ben, GARDEN);
  const answered = ben.waitForResponse("**/api/auth/session");
  await ben.goto(NAME_STEP);
  await answered;
  await settle(ben);
  await expect(nameBox(ben)).toHaveValue("");
  expect(await sawGarden()).toBe(false);
  await nameBox(ben).fill(TENANTS);
  await expect.poll(() => browserDraft(ben)).toMatchObject({ title: TENANTS });
  await ben.reload();
  await expect(nameBox(ben)).toHaveValue(TENANTS);
  expect(await sawGarden()).toBe(false);

  await ben.goto("/profile", { waitUntil: "networkidle" });
  const logOut = ben.getByRole("button", { name: profile.optionLogout });
  await logOut.click();
  await expect(logOut).toHaveCount(0);
  await settle(ben);
  await ben.goto(NAME_STEP, { waitUntil: "networkidle" });
  await settle(ben);
  await expect(nameBox(ben)).toHaveValue("");
  await ben.close();

  await context.addCookies(maya);
  await answerSessionLate(page);
  const sawTenants = await watchFor(page, TENANTS);
  await page.goto(NAME_STEP);
  await expect(nameBox(page)).toHaveValue(GARDEN);
  expect(await sawTenants()).toBe(false);
});

test("a tab that comes back to Create shows the draft of the account logged in now", async ({
  page,
  context,
}) => {
  await logIn(page, emailOf("maya"));
  await putDraft(page, { title: GARDEN });
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(GARDEN);
  await page.evaluate(() => {
    (window as Window & { sameDocument?: boolean }).sameDocument = true;
  });
  await page.getByRole("link", { name: "CommunityRule", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page
    .getByRole("link", { name: header.ariaLabels.goToProfile })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);

  const maya = await context.cookies();
  await context.clearCookies();
  const ben = await context.newPage();
  await logIn(ben, emailOf("ben"));
  await ben.close();

  await answerSessionLate(page);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  const sawGarden = await watchFor(page, GARDEN);
  const answered = page.waitForResponse("**/api/auth/session");
  await page.goBack();
  await expect(page).toHaveURL(/\/create\/community-name$/);
  await answered;
  await settle(page);
  await expect(nameBox(page)).toHaveValue("");
  expect(await sawGarden()).toBe(false);
  expect(
    await page.evaluate(
      () => (window as Window & { sameDocument?: boolean }).sameDocument,
    ),
  ).toBe(true);

  await context.clearCookies();
  await context.addCookies(maya);
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(GARDEN);
});

test("Log out applies only to the account the page shows", async ({
  page,
  context,
}) => {
  await logIn(page, emailOf("maya"));
  await putDraft(page, { title: GARDEN });
  await page.goto("/profile", { waitUntil: "networkidle" });
  await settle(page);
  const maya = await context.cookies();
  await context.clearCookies();

  const ben = await context.newPage();
  await logIn(ben, emailOf("ben"));
  await putDraft(ben, { title: TENANTS });

  await page.getByRole("button", { name: profile.optionLogout }).click();
  await expect(page.getByText(profile.accountOther)).toBeVisible();
  await settle(page);

  await ben.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(ben)).toHaveValue(TENANTS);
  await ben.goto("/profile", { waitUntil: "networkidle" });
  await expect(
    ben.getByRole("button", { name: profile.optionLogout }),
  ).toBeVisible();
  await ben.close();

  await context.clearCookies();
  await context.addCookies(maya);
  await page.goto(NAME_STEP, { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(GARDEN);
});
