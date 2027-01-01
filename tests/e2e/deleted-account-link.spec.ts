import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hashSessionToken } from "../../lib/server/hash";
import deleteAccount from "../../messages/en/modals/deleteAccount.json";
import login from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import { confirmLink, putDraft, readLinkFor, serverLog } from "./helpers";

/**
 * Login links and the account they belong to. Skipped unless TEST_DATABASE_URL
 * and SESSION_SECRET are the ones the app under test runs with and
 * E2E_SERVER_LOG is its output (docs/testing-guide.md).
 */
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const pepper = process.env.SESSION_SECRET?.trim() ?? "";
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

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** The form sends one link a minute, and the test needs that one later. */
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
  await page.waitForURL("**/profile");
  await page.waitForLoadState("networkidle");
}

test("a login link asked for before the account was deleted opens the expired page", async ({
  page,
  browser,
}) => {
  const mark = randomUUID();
  const email = `ana-${mark}@example.org`;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${mark}` });
  await logIn(page, email);

  const device = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `e2e-other-${mark}` },
  });
  try {
    const other = await device.newPage();
    await other.goto("/");
    await putDraft(other, { title: `Juniper Street ${mark.slice(0, 8)}` });
    await other.goto("/create/community-save", { waitUntil: "networkidle" });
    await other.locator('input[type="email"]').fill(email);
    await button(other, "Send the link").click();
    await expect(
      other.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
  } finally {
    await device.close();
  }
  const link = await readLinkFor(email);

  await button(page, profile.deleteAccount).click();
  const dialog = page.getByRole("dialog", { name: deleteAccount.title });
  await dialog
    .getByRole("checkbox", { name: deleteAccount.confirmLabel })
    .click();
  await dialog
    .getByRole("button", { name: deleteAccount.confirm, exact: true })
    .click();
  await expect(page.getByText(profile.accountDeletedTitle)).toBeVisible();

  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: login.expiredTitle }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toBeVisible();
  expect(await prisma.user.count({ where: { email } })).toBe(0);
  expect(await prisma.magicLinkToken.count({ where: { email } })).toBe(0);
});

test("the login form asks for another address when one is refused, then logs in", async ({
  page,
}) => {
  const mark = randomUUID();
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${mark}` });
  await page.goto("/login", { waitUntil: "networkidle" });
  const box = page.getByRole("textbox", { name: login.emailLabel });
  await box.fill(`ana.${mark}@exam_ple.org`);
  await button(page, login.sendMagicLink).click();
  await expect(page.getByText(login.errors.emailInvalid)).toBeVisible();
  // Safari gives a clicked button no focus, so there the field takes it.
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.tagName))
    .not.toBe("BODY");

  const email = `ana.${mark}@example.org`;
  await box.fill(email);
  await button(page, login.sendMagicLink).click();
  await expect(page.getByText(login.successTitle)).toBeVisible();
  await confirmLink(page, await readLinkFor(email));
  await page.waitForURL("**/profile");
  expect(await prisma.user.count({ where: { email } })).toBe(1);
});
