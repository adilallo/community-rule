import { randomUUID } from "node:crypto";
import { type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { ACCOUNT_UPLOAD_BYTES } from "../../lib/server/accountCaps";
import logoWords from "../../messages/en/components/logoUpload.json";
import upload from "../../messages/en/create/upload.json";
import confirmStakeholders from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import topNav from "../../messages/en/create/topNav.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import {
  confirmLink,
  doubleText,
  readLinkFor,
  serverLog,
  stageLogo,
  testWithStoredFiles as test,
} from "./helpers";

/**
 * An account with no room for another file: what it says beside the picture,
 * and that logging in, saving and finishing still work.
 */
const { expect } = test;
const PICTURE = "public/assets/marketing/avatar-1.png";
const SMALL_PICTURE = {
  name: "dot.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};
const DRAFT = {
  title: "Juniper Street Food Share",
  communityContext: "We share meals on Sundays.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We waste nothing.", signals: "Full bins." },
  },
};

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click();
const dialogOf = (page: Page) =>
  page.locator("[role=dialog]:not([data-nextjs-dialog])");

async function startDraft(page: Page) {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await page.evaluate(
    (draft) => localStorage.setItem("create-flow-anonymous", draft),
    JSON.stringify(DRAFT),
  );
}

/** Opens an agreement's own section that holds a file. */
async function openFileSection(page: Page) {
  await page.goto("/create/communication-methods", {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: /^See all/ }).click();
  await page.locator('[data-card-id="accounts-and-keys"]').click();
  await press(page, "Add your own section");
  await dialogOf(page)
    .getByRole("button", { name: "File", exact: true })
    .click();
}

const fileBox = (page: Page) => dialogOf(page).locator('input[type="file"]');

test.describe("The message beside the file", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({
        json: { user: { id: "u1", email: "ana@example.org" } },
      }),
    );
    await page.route("**/api/drafts/me*", (route) =>
      route.fulfill({ json: { draft: null } }),
    );
    await page.route("**/api/uploads", (route) =>
      route.fulfill({
        status: 409,
        json: {
          error: { code: "conflict", message: upload.errors.noRoom },
          details: { reason: "noRoom" },
        },
      }),
    );
  });

  for (const width of [320, 1280]) {
    test(`a logo's fits its place at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await startDraft(page);
      await page.goto("/create/community-upload", { waitUntil: "networkidle" });
      const place = page.getByRole("group", { name: logoWords.fieldLabel });
      const before = await place.boundingBox();
      await page.locator('input[type="file"]').setInputFiles(PICTURE);

      const line = place.locator("p:not([role=status])");
      await expect(line).toHaveText(logoWords.noRoom);
      await expect(
        place.getByRole("button", { name: logoWords.upload }),
      ).toHaveAccessibleDescription(logoWords.noRoom);
      const [box, text] = [await place.boundingBox(), await line.boundingBox()];
      expect(box).toEqual(before);
      expect(text!.y).toBeGreaterThanOrEqual(box!.y);
      expect(text!.y + text!.height).toBeLessThanOrEqual(box!.y + box!.height);

      await doubleText(page.locator("main"));
      const [large, words] = [
        (await place.boundingBox())!,
        (await line.boundingBox())!,
      ];
      const button = (await place
        .getByRole("button", { name: logoWords.upload })
        .boundingBox())!;
      const above = button.y - large.y;
      const below = large.y + large.height - words.y - words.height;
      expect(Math.min(above, below)).toBeGreaterThanOrEqual(16);
    });
  }

  test("a section's names the limit", async ({ page }) => {
    await openFileSection(page);
    await fileBox(page).setInputFiles(PICTURE);
    await expect(
      dialogOf(page).getByText(upload.errors.noRoom).first(),
    ).toBeVisible();
  });
});

/**
 * Skipped unless TEST_DATABASE_URL is the one the app under test runs with and
 * E2E_SERVER_LOG is its output (docs/testing-guide.md). It leaves its accounts
 * and Rules there.
 */
test.describe("A full account", () => {
  const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
  test.skip(
    !databaseUrl || !serverLog,
    "Needs the app's own test database and its log",
  );
  test.slow();

  const prisma = new PrismaClient({
    datasourceUrl: databaseUrl || undefined,
    log: [],
  });
  test.beforeAll(() =>
    onThrowawayDatabase(prisma, databaseUrl, async () => {}),
  );
  test.afterAll(() => prisma.$disconnect());

  let user = { id: "", email: "" };
  const stored = () => prisma.upload.count({ where: { userId: user.id } });

  async function makeAccount(freeBytes: number) {
    user = await prisma.user.create({
      data: { email: `room-${randomUUID().slice(0, 8)}@example.org` },
    });
    await prisma.upload.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        mimeType: "application/pdf",
        purpose: "customMethodAttachment",
        byteLength: ACCOUNT_UPLOAD_BYTES - freeBytes,
      },
    });
  }

  /** Logs in with the draft in this browser, over a link in the email. */
  async function logInWithDraft(page: Page) {
    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    await page.locator('input[type="email"]').fill(user.email);
    await press(page, "Send the link");
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    await confirmLink(page, await readLinkFor(user.email));
    await page.waitForURL(/\/create\/review/);
  }

  const banner = (page: Page) =>
    page.getByRole("alert").filter({ hasText: upload.logoFailedTitle });
  async function readBannerAndClose(page: Page) {
    await expect(banner(page)).toContainText(logoWords.noRoom);
    await banner(page).getByRole("button", { name: "Close" }).click();
    await expect(banner(page)).toHaveCount(0);
  }

  test.beforeEach(async ({ page }) => {
    // The limits are per network, and the tests share one.
    const part = () => Math.floor(Math.random() * 256);
    await page.context().setExtraHTTPHeaders({
      "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
    });
  });

  test("logs in with a waiting logo, then saves and leaves", async ({
    page,
  }) => {
    await makeAccount(0);
    await startDraft(page);
    await stageLogo(page);
    await logInWithDraft(page);
    await readBannerAndClose(page);
    const draft = () =>
      prisma.ruleDraft.findUnique({ where: { userId: user.id } });
    await expect
      .poll(async () => (await draft())?.payload)
      .toMatchObject({ title: DRAFT.title });

    await page.goto("/create/community-name", { waitUntil: "networkidle" });
    await readBannerAndClose(page);
    const title = "Juniper Street Kitchen";
    await page
      .getByRole("textbox", { name: "Community name", exact: true })
      .fill(title);
    await press(page, topNav.saveAndExit);
    await expect(banner(page)).toContainText(logoWords.noRoom);
    await expect(page).toHaveURL(/\/create\/community-name/);
    await expect
      .poll(async () => (await draft())?.payload)
      .toMatchObject({ title });
    expect((await draft())?.payload).not.toHaveProperty("communityAvatarUrl");

    await press(page, topNav.saveAndExit);
    await page.waitForURL("**/profile");
    expect(await stored()).toBe(1);
  });

  test("finishes a Rule without the waiting logo", async ({ page }) => {
    await makeAccount(0);
    await startDraft(page);
    await stageLogo(page);
    await logInWithDraft(page);
    await page.goto("/create/confirm-stakeholders", {
      waitUntil: "networkidle",
    });
    await readBannerAndClose(page);

    await press(page, confirmStakeholders.finishWithoutInviting);
    await page.waitForURL(/\/create\/completed/);
    await expect(banner(page)).toContainText(logoWords.noRoom);
    const rules = await prisma.publishedRule.findMany({
      where: { userId: user.id },
    });
    expect(rules).toHaveLength(1);
    expect(rules[0].title).toBe(DRAFT.title);
    expect(rules[0].document).not.toHaveProperty("communityAvatarUrl");
    expect(await stored()).toBe(1);
  });

  test("refuses a section's file and takes a smaller one", async ({ page }) => {
    await makeAccount(SMALL_PICTURE.buffer.length);
    await startDraft(page);
    await logInWithDraft(page);
    await openFileSection(page);

    await fileBox(page).setInputFiles(PICTURE);
    const message = dialogOf(page).getByText(upload.errors.noRoom).first();
    await expect(message).toBeVisible();
    expect(await stored()).toBe(1);

    await fileBox(page).setInputFiles(SMALL_PICTURE);
    await expect(
      dialogOf(page).getByRole("img", { name: "Preview of uploaded file" }),
    ).toBeVisible();
    await expect(message).toHaveCount(0);
    expect(await stored()).toBe(2);
  });
});
