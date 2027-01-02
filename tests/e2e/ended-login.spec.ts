import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashSessionToken } from "../../lib/server/hash";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import confirmStakeholders from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import login from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import { putDraft } from "./helpers";

/**
 * A login that ends while a page is open, one made in another tab, and a Finish
 * whose answer is lost.
 * Skipped unless TEST_DATABASE_URL and SESSION_SECRET are the ones the app
 * under test runs with and E2E_SERVER_LOG is its output
 * (docs/testing-guide.md). It adds rows and removes only its own.
 */
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const pepper = process.env.SESSION_SECRET?.trim() ?? "";
const serverLog = process.env.E2E_SERVER_LOG?.trim() ?? "";
test.skip(
  !databaseUrl || !pepper || !serverLog,
  "Needs the app's own test database and its log",
);

const prisma = new PrismaClient({
  datasourceUrl: databaseUrl || undefined,
  log: [],
});
// Refuses before a test writes or deletes anything.
test.beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));
test.afterAll(() => prisma.$disconnect());

const DRAFT = {
  communityContext: "We share meals on Sundays.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
};

let mark = "";
let user = { id: "", email: "" };
const title = () => `Juniper Street ${mark}`;

test.beforeEach(async ({ page }) => {
  mark = randomUUID().slice(0, 8);
  // The limits are per network, and the tests share one.
  const part = () => Math.floor(Math.random() * 256);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
});

async function logIn(page: Page, name = "ana") {
  user = await prisma.user.create({
    data: { email: `${name}-${mark}@example.org` },
  });
  const token = randomUUID();
  await prisma.magicLinkToken.create({
    data: {
      email: user.email,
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
}

const endLogin = () =>
  prisma.session.deleteMany({ where: { userId: user.id } });

/** Never put the result in a test title or an assertion message: it logs a person in. */
async function readLink(): Promise<string> {
  let link = "";
  await expect
    .poll(() => {
      const line = readFileSync(serverLog, "utf8")
        .split("\n")
        .filter((entry) => entry.includes(` link for ${user.email}: `))
        .at(-1);
      link = line?.split(`${user.email}: `)[1]?.trim() ?? "";
      return link.length > 0;
    })
    .toBe(true);
  return link;
}

async function logInFromDialog(page: Page) {
  const dialog = page.getByRole("dialog", { name: login.title });
  await dialog.getByRole("textbox").fill(user.email);
  await dialog.getByRole("button", { name: login.sendMagicLink }).click();
  await expect(page.getByText(login.successTitle)).toBeVisible();
  await page.goto(await readLink());
  await page
    .getByRole("button", { name: login.confirmButton, exact: true })
    .click();
}

const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });

test("Save and exit asks for a login and comes back to the step with every answer", async ({
  page,
}) => {
  await logIn(page);
  await putDraft(page, { ...DRAFT, title: title() });
  await page.goto("/create/community-name", { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(title());
  await nameBox(page).fill(`${title()} West`);
  await endLogin();
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();

  await expect(page.getByRole("dialog", { name: login.title })).toBeVisible();
  await expect(page.getByText(/check your connection/i)).toHaveCount(0);
  await logInFromDialog(page);

  await page.waitForURL((url) => url.pathname === "/create/community-name");
  await expect(nameBox(page)).toHaveValue(`${title()} West`);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();
  await page.waitForURL((url) => url.pathname === "/profile");
  const saved = await prisma.ruleDraft.findUnique({
    where: { userId: user.id },
  });
  expect(saved?.payload).toMatchObject({ ...DRAFT, title: `${title()} West` });
});

test("Save and exit applies only to the account the page shows", async ({
  page,
}) => {
  await logIn(page);
  const shown = user;
  const draftOf = (userId: string) =>
    prisma.ruleDraft.findUnique({ where: { userId } });
  await prisma.ruleDraft.create({
    data: {
      userId: shown.id,
      payload: { ...DRAFT, title: title(), currentStep: "community-name" },
    },
  });
  await page.goto("/create/community-name", { waitUntil: "networkidle" });
  await expect(nameBox(page)).toHaveValue(title());
  await nameBox(page).fill(`${title()} West`);

  const other = await page.context().newPage();
  await logIn(other, "bo");
  await prisma.ruleDraft.create({
    data: { userId: user.id, payload: { ...DRAFT, title: "Fern Court" } },
  });
  const before = [await draftOf(shown.id), await draftOf(user.id)];
  await page
    .getByRole("button", { name: "Save and exit", exact: true })
    .click();

  await expect(page.getByRole("dialog", { name: login.title })).toBeVisible();
  await expect(page).toHaveURL(/\/create\/community-name/);
  // The login window hides the page behind it from getByRole.
  await expect(
    page.getByRole("textbox", {
      name: "Community name",
      exact: true,
      includeHidden: true,
    }),
  ).toHaveValue(`${title()} West`);
  expect([await draftOf(shown.id), await draftOf(user.id)]).toEqual(before);
});

test("a draft that cannot load because the login ended asks for a login, then loads", async ({
  page,
}) => {
  await logIn(page);
  await prisma.ruleDraft.create({
    data: {
      userId: user.id,
      payload: { ...DRAFT, title: title(), currentStep: "community-name" },
    },
  });
  // The page still counts as logged in: the login ends between its two reads.
  await page.route("**/api/drafts/me*", async (route) => {
    await endLogin();
    await route.continue();
  });
  await page.goto("/create/community-name");
  await expect(page.getByRole("dialog", { name: login.title })).toBeVisible();
  await page.unroute("**/api/drafts/me*");
  await logInFromDialog(page);

  await page.waitForURL((url) => url.pathname === "/create/community-name");
  await expect(nameBox(page)).toHaveValue(title());
});

test("a guest whose Finish got no answer finds the same Rule on the next press", async ({
  page,
}) => {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, { ...DRAFT, title: title() });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await page.route(
    "**/api/rules",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  const finish = page
    .getByRole("button", { name: confirmStakeholders.finishWithoutInviting })
    .first();
  await finish.click();
  await expect(page.getByText(/Your answers are still here/)).toBeVisible();
  await finish.click();
  await page.waitForURL(/\/create\/completed/);
  await expect(page.getByText(title()).first()).toBeVisible();
  expect(await prisma.publishedRule.count({ where: { title: title() } })).toBe(
    1,
  );
});

test("the finished page knows its owner after a login in another tab", async ({
  page,
}) => {
  user = { id: "", email: `ana-${mark}@example.org` };
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, { ...DRAFT, title: title() });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: confirmStakeholders.finishWithoutInviting })
    .first()
    .click();
  await page.waitForURL(/\/create\/completed/);
  const line = page.getByText(completed.onlyThisBrowserCanEdit);
  await expect(line).toHaveCount(1);
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: completed.guestClaimHintTitle })
      .filter({ has: line }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: completed.guestClaimHintAction, exact: true })
    .last()
    .click();
  const loginDialog = page.getByRole("dialog");
  await loginDialog.getByRole("textbox").fill(user.email);
  await loginDialog.getByRole("button", { name: login.sendMagicLink }).click();
  await expect(page.getByText(login.successTitle)).toBeVisible();

  const other = await page.context().newPage();
  await other.goto(await readLink());
  await other
    .getByRole("button", { name: login.confirmButton, exact: true })
    .click();
  await other.waitForURL("**/profile*");
  const question = other.getByRole("dialog", {
    name: profile.guestClaimsTitleOne.replace("{email}", user.email),
  });
  await question
    .getByRole("button", { name: profile.guestClaimsAttach })
    .click();
  await expect(question).toHaveCount(0);

  await page.reload({ waitUntil: "networkidle" });
  await expect(
    page.getByText(completed.onlyYouCanEdit.replace("{email}", user.email)),
  ).toBeVisible();
  await expect(page.getByText(completed.guestClaimHintTitle)).toHaveCount(0);
});

test("Profile says the login ended, to wait, and that a Rule is gone", async ({
  page,
}) => {
  await logIn(page);
  const rule = await prisma.publishedRule.create({
    data: { userId: user.id, title: title(), document: { sections: [] } },
  });
  await page.reload({ waitUntil: "networkidle" });
  await prisma.publishedRule.delete({ where: { id: rule.id } });
  await page
    .getByRole("button", {
      name: profile.deleteNamed.replace("{{title}}", title()),
    })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: profile.deleteRuleConfirmCta })
    .click();
  await expect(page.getByText(profile.ruleGone)).toBeVisible();

  await page.getByRole("button", { name: profile.optionChangeEmail }).click();
  const dialog = page.getByRole("dialog");
  const field = dialog.getByLabel(profile.emailChangeNewEmailLabel);
  const send = dialog.getByRole("button", { name: profile.emailChangeSubmit });
  await field.fill(user.email);
  await send.click();
  await expect(dialog.getByText(profile.emailChangeInUse)).toBeVisible();

  await field.fill(`new-${mark}@example.org`);
  await send.click();
  await expect(dialog).toContainText(`new-${mark}@example.org`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: profile.optionChangeEmail }).click();
  await field.fill(`other-${mark}@example.org`);
  await send.click();
  await expect(dialog.getByText(profile.emailChangeRateLimited)).toBeVisible();

  await endLogin();
  await send.click();
  await expect(dialog.getByText(profile.emailChangeLoggedOut)).toBeVisible();
});
