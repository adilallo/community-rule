import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashRuleClaimToken, hashSessionToken } from "../../lib/server/hash";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import footer from "../../messages/en/create/footer.json";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import confirmStakeholders from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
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
 * A login offers the finished Rules of its link and of this browser, and Log
 * out asks first when one is in no account. Skipped unless TEST_DATABASE_URL
 * and SESSION_SECRET are the ones the app under test runs with
 * (docs/testing-guide.md). It adds rows and removes only its own.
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
const ownAddress = () => {
  const part = () => Math.floor(Math.random() * 256);
  // Finishing and login links are limited for each address.
  return { "x-forwarded-for": `10.${part()}.${part()}.${part()}` };
};
test.beforeEach(async ({ context }) => {
  mark = randomUUID().slice(0, 8);
  await context.setExtraHTTPHeaders(ownAddress());
});
test.afterEach(async () => {
  await prisma.publishedRule.deleteMany({
    where: { title: { endsWith: mark } },
  });
  await prisma.user.deleteMany({
    where: { email: { endsWith: `-${mark}@example.org` } },
  });
});

const question = draftQuestion.logOut;
const emailOf = (name: string) => `${name}-${mark}@example.org`;
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const logOut = (page: Page) => button(page, profile.optionLogout);
const offer = (
  page: Page,
  email: string,
  words = profile.guestClaimsTitleOne,
) => page.getByRole("dialog", { name: words.replace("{email}", email) });
const anyOffer = (page: Page) =>
  page.getByRole("button", { name: profile.guestClaimsAttach });
const asked = (page: Page, title = question.ruleTitle) =>
  page.getByRole("dialog", { name: title });
const inProfile = (page: Page, title: string) =>
  button(page, profile.deleteNamed.replace("{{title}}", title));

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

async function openProfile(page: Page) {
  await page.goto("/profile", { waitUntil: "networkidle" });
  await settle(page);
}

/** The page loads itself again after Log out. */
async function expectLoggedOut(page: Page) {
  await expect(
    page.getByRole("heading", { name: profile.signInPrompt }),
  ).toBeVisible();
  await settle(page);
}

async function finishRule(page: Page, title: string) {
  await page.goto("/learn", { waitUntil: "networkidle" });
  await putDraft(page, {
    title,
    communityContext: "We grow food together.",
    selectedCoreValueIds: ["ecology"],
    coreValuesChipsSnapshot: [
      { id: "ecology", label: "Ecology", state: "selected" },
    ],
  });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await button(page, confirmStakeholders.finishWithoutInviting).first().click();
  await page.waitForURL(/\/create\/completed/);
  await expect.poll(() => browserDraft(page)).toBeNull();
}

/** Straight into the database: one browser can finish only one Rule a minute. */
async function holdRules(page: Page, baseURL: string, ...titles: string[]) {
  const tokens = titles.map(() => randomUUID());
  for (const [n, title] of titles.entries()) {
    await prisma.publishedRule.create({
      data: {
        title,
        document: { sections: [] },
        claimTokenHash: hashRuleClaimToken(tokens[n]!, pepper),
      },
    });
  }
  await page.context().addCookies([
    {
      name: "cr_rule_claim",
      value: encodeURIComponent(JSON.stringify(tokens)),
      url: baseURL,
    },
  ]);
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

async function askForLink(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').first().fill(email);
  await button(page, loginCopy.sendMagicLink).click();
  await expect(page.getByText(loginCopy.successTitle).first()).toBeVisible();
}

async function add(page: Page) {
  await anyOffer(page).click();
  await expect(anyOffer(page)).toHaveCount(0);
}
async function doNotAdd(page: Page) {
  await button(page, profile.guestClaimsDecline).click();
  await expect(anyOffer(page)).toHaveCount(0);
}

const noSidewaysScroll = async (page: Page, width: number) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width);

for (const width of [390, 1280]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: 800 } });

    test("the link of Save your progress also offers a Rule finished later", async ({
      page,
    }) => {
      test.skip(serverLog === "", "needs E2E_SERVER_LOG");
      const email = emailOf("ana");
      const title = `Fern Street ${mark}`;
      await page.goto("/learn", { waitUntil: "networkidle" });
      await putDraft(page, { title: "Fern Street" });
      await page.goto("/create/community-save", { waitUntil: "networkidle" });
      await page.locator('input[type="email"]').fill(email);
      await button(page, footer.submitEmail).click();
      await expect(
        page.getByRole("heading", { name: "Here is your community" }),
      ).toBeVisible();

      await finishRule(page, title);
      await confirmLink(page, await readLinkFor(email));
      await expect(offer(page, email)).toContainText(title);
      await add(page);
      await openProfile(page);
      await expect(inProfile(page, title)).toBeVisible();
      await expect(anyOffer(page)).toHaveCount(0);
    });

    test("a link asked for after Finish offers the Rule once", async ({
      page,
    }) => {
      test.skip(serverLog === "", "needs E2E_SERVER_LOG");
      const email = emailOf("ana");
      const title = `Fern Street ${mark}`;
      await finishRule(page, title);
      await askForLink(page, email);
      await confirmLink(page, await readLinkFor(email));
      await expect(offer(page, email).getByRole("listitem")).toHaveText([
        title,
      ]);
      await add(page);
      await expect(inProfile(page, title)).toBeVisible();

      await logOut(page).click();
      await expectLoggedOut(page);
      await expect(asked(page)).toHaveCount(0);
    });

    test("after Do not add, the Rule still opens and can be edited here", async ({
      page,
    }) => {
      const title = `Fern Street ${mark}`;
      const changed = `Fern Street Farm ${mark}`;
      await finishRule(page, title);
      const { id } = await prisma.publishedRule.findFirstOrThrow({
        where: { title },
      });
      await logIn(page, emailOf("ana"));
      await doNotAdd(page);
      await page.reload({ waitUntil: "networkidle" });
      await settle(page);
      await expect(logOut(page)).toBeVisible();
      await expect(anyOffer(page)).toHaveCount(0);

      await page.goto(`/create/completed?ruleId=${id}`, {
        waitUntil: "networkidle",
      });
      await settle(page);
      await expect(page.getByText(title).first()).toBeVisible();
      await button(page, topNav.edit).first().click();
      await page.waitForURL("**/create/edit-rule");
      await settle(page);
      await button(page, `Edit ${title}`).click();
      await page.getByRole("dialog").getByRole("textbox").fill(changed);
      await button(page, "Save").click();
      await button(page, footer.saveEdit).click();
      await page.waitForURL(/\/create\/completed/);
      expect(
        await prisma.publishedRule.findUniqueOrThrow({
          where: { id },
          select: { title: true, userId: true },
        }),
      ).toEqual({ title: changed, userId: null });
    });

    test("Log out asks after Do not add, and Keep offers the Rule again", async ({
      page,
      baseURL,
    }) => {
      const email = emailOf("ana");
      const title = `Fern Street ${mark}`;
      await holdRules(page, baseURL!, title);
      await logIn(page, email);
      await doNotAdd(page);

      await logOut(page).click();
      await expect(asked(page)).toContainText(
        question.ruleDescription.replace("{name}", title),
      );
      await expect(asked(page).locator(":focus")).toHaveCount(1);
      await noSidewaysScroll(page, width);
      await button(page, question.keep).press("Enter");

      await expect(asked(page)).toHaveCount(0);
      await expect(offer(page, email)).toContainText(title);
      await expect(offer(page, email).locator(":focus")).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(anyOffer(page)).toHaveCount(0);
      await expect(logOut(page)).toBeFocused();

      await page.keyboard.press("Enter");
      await button(page, question.keep).click();
      await add(page);
      await expect(inProfile(page, title)).toBeVisible();
      await logOut(page).click();
      await expectLoggedOut(page);
      await expect(asked(page)).toHaveCount(0);
    });

    test("Log out in its question ends the login", async ({
      page,
      baseURL,
    }) => {
      const email = emailOf("ana");
      await holdRules(
        page,
        baseURL!,
        `Fern Street ${mark}`,
        `Oak Street ${mark}`,
      );
      await logIn(page, email);
      await expect(
        offer(page, email, profile.guestClaimsTitle).getByRole("listitem"),
      ).toHaveText([`Fern Street ${mark}`, `Oak Street ${mark}`]);
      await doNotAdd(page);

      await logOut(page).click();
      const dialog = asked(page, question.rulesTitle);
      await expect(dialog).toContainText(
        question.rulesDescription.replace("{count}", "2"),
      );
      await dialog
        .getByRole("button", { name: question.proceed, exact: true })
        .click();
      await expectLoggedOut(page);
      await page.goto("/create/completed");
      await expect(
        page.getByRole("heading", { level: 1, name: completed.noRuleTitle }),
      ).toBeVisible();

      await logIn(page, email);
      await expect(logOut(page)).toBeVisible();
      await expect(anyOffer(page)).toHaveCount(0);
    });

    test("the question names the account that is logged in", async ({
      page,
      baseURL,
    }) => {
      const title = `Fern Street ${mark}`;
      await holdRules(page, baseURL!, title);
      await logIn(page, emailOf("ana"));
      await expect(offer(page, emailOf("ana"))).toContainText(title);
      await doNotAdd(page);

      await logIn(page, emailOf("ben"));
      await expect(offer(page, emailOf("ben"))).toContainText(title);
      await add(page);
      await expect(inProfile(page, title)).toBeVisible();
      await logOut(page).click();
      await expectLoggedOut(page);

      await logIn(page, emailOf("ana"));
      await expect(logOut(page)).toBeVisible();
      await expect(anyOffer(page)).toHaveCount(0);
      await expect(inProfile(page, title)).toHaveCount(0);
    });

    test("a login link offers the Rules it was asked for with", async ({
      page,
      browser,
      baseURL,
    }) => {
      test.skip(serverLog === "", "needs E2E_SERVER_LOG");
      const email = emailOf("ana");
      const fern = `Fern Street ${mark}`;
      const oak = `Oak Street ${mark}`;
      await holdRules(page, baseURL!, fern);
      await askForLink(page, email);
      await finishRule(page, oak);

      const second = await browser.newContext({
        baseURL,
        ignoreHTTPSErrors: true,
        viewport: { width, height: 800 },
        extraHTTPHeaders: ownAddress(),
      });
      const other = await second.newPage();
      await confirmLink(other, await readLinkFor(email));
      await expect(offer(other, email).getByRole("listitem")).toHaveText([
        fern,
      ]);
      await add(other);
      await expect(inProfile(other, fern)).toBeVisible();
      await expect(inProfile(other, oak)).toHaveCount(0);
      await logOut(other).click();
      await expectLoggedOut(other);
      await second.close();

      await logIn(page, email);
      await expect(offer(page, email).getByRole("listitem")).toHaveText([oak]);
    });

    test("Log out and continue asks about the Rule too", async ({
      page,
      baseURL,
    }) => {
      const email = emailOf("ana");
      const title = `Fern Street ${mark}`;
      await holdRules(page, baseURL!, title);
      await logIn(page, email);
      await doNotAdd(page);
      const leave = async () => {
        await page.goto(
          "/login?error=stakeholder_wrong_account&next=%2Ftemplates",
          { waitUntil: "networkidle" },
        );
        await settle(page);
        await button(page, loginCopy.logoutAndContinue).click();
      };
      const heading = page.getByRole("heading", { name: question.ruleTitle });

      await leave();
      await expect(heading).toBeVisible();
      await button(page, question.keep).click();
      await expect(heading).toHaveCount(0);
      await openProfile(page);
      await expect(offer(page, email)).toContainText(title);

      await leave();
      await button(page, question.proceed).click();
      await expect(page).toHaveURL(/\/templates$/);
      await logIn(page, email);
      await expect(logOut(page)).toBeVisible();
      await expect(anyOffer(page)).toHaveCount(0);
    });
  });
}

test("a long email address fits the question on a phone", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const email = emailOf("gardeners.of.fern.street.and.hawthorne.lane.together");
  await holdRules(page, baseURL!, `Fern Street ${mark}`);
  await logIn(page, email);
  const title = offer(page, email).getByRole("heading").first();
  await expect(title).toBeVisible();
  const box = (await title.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(
    await title.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(0);
  await expect(anyOffer(page)).toBeInViewport();
  await noSidewaysScroll(page, 390);
});
