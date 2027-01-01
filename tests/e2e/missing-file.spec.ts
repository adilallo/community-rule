import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import logoWords from "../../messages/en/components/logoUpload.json";
import confirmStakeholders from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import publish from "../../messages/en/create/reviewAndComplete/publish.json";
import upload from "../../messages/en/create/upload.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import {
  browserDraft,
  confirmLink,
  putDraft,
  readLinkFor,
  serverLog,
} from "./helpers";

/** Finish checks that every file is still there, and asks for one that is not. */
const PICTURE = {
  name: "shelf.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};

function draftWith(address: string) {
  return {
    title: "Juniper Street Food Share",
    communityContext: "We share meals on Sundays.",
    selectedCommunicationMethodIds: ["signal"],
    communicationMethodDetailsById: {
      signal: {
        corePrinciple: "We talk in the open.",
        logisticsAdmin: "Post here.",
        codeOfConduct: "No pile-ons.",
      },
    },
    customMethodCardFieldBlocksById: {
      signal: [
        {
          kind: "upload",
          id: "shelf",
          blockTitle: "Shelf plan",
          fileName: "shelf.png",
          assetUrl: address,
        },
      ],
    },
  };
}

const noFile = () => `/api/uploads/${randomUUID()}`;
const dialogOf = (page: Page) =>
  page.locator("[role=dialog]:not([data-nextjs-dialog])");

test.beforeEach(async ({ page }) => {
  // Finishing is limited for each address, and the tests share one.
  const part = () => Math.floor(Math.random() * 256);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
});

async function pressFinish(page: Page) {
  await page.goto("/create/confirm-stakeholders", {
    waitUntil: "networkidle",
  });
  await page
    .getByRole("button", { name: confirmStakeholders.finishWithoutInviting })
    .click();
}

const refusal = (page: Page) =>
  page.getByRole("alert").filter({ hasText: publish.publishBannerTitle });

async function expectRefused(page: Page) {
  await expect(refusal(page)).toContainText(
    publish.fileGone.replace("{cards}", "Signal"),
  );
  await expect(page).toHaveURL(/\/create\/confirm-stakeholders/);
}

/** Opens the agreement's section that asks for its file again. */
async function openFileSection(page: Page) {
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await page
    .locator("[data-create-flow-main]")
    .getByRole("button", { name: "Signal", exact: true })
    .click();
  await dialogOf(page).getByRole("button", { name: "Shelf plan" }).click();
  await expect(
    dialogOf(page).getByText(upload.errors.gone).first(),
  ).toBeVisible();
}

for (const width of [390, 1280]) {
  test(`a file in an agreement that is not there stops Finish at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const draft = draftWith(noFile());
    await page.goto("/create/informational", { waitUntil: "networkidle" });
    await putDraft(page, draft);

    await pressFinish(page);
    await expectRefused(page);
    expect(await browserDraft(page)).toMatchObject(draft);

    await openFileSection(page);
  });
}

test("a logo that is not there is asked for on its step and stops nothing", async ({
  page,
}) => {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, {
    title: "Juniper Street Food Share",
    communityAvatarUrl: noFile(),
  });
  await page.goto("/create/community-upload", { waitUntil: "networkidle" });
  await expect(
    page
      .getByRole("group", { name: logoWords.fieldLabel })
      .getByText(logoWords.gone)
      .first(),
  ).toBeVisible();

  await pressFinish(page);
  await page.waitForURL(/\/create\/completed/);
  await expect(
    page.getByText("Juniper Street Food Share").first(),
  ).toBeVisible();
});

/**
 * Skipped unless TEST_DATABASE_URL is the one the app under test runs with and
 * E2E_SERVER_LOG is its output (docs/testing-guide.md). It leaves its account
 * and Rule there.
 */
test.describe("With an account", () => {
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

  test("the Rule finishes once the file is added again", async ({ page }) => {
    const email = `file-${randomUUID().slice(0, 8)}@example.org`;
    const { id: userId } = await prisma.user.create({ data: { email } });
    const rules = () => prisma.publishedRule.findMany({ where: { userId } });
    const address = noFile();

    await page.goto("/create/informational", { waitUntil: "networkidle" });
    await putDraft(page, draftWith(address));
    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    await page.locator('input[type="email"]').fill(email);
    await page
      .getByRole("button", { name: "Send the link", exact: true })
      .first()
      .click();
    await confirmLink(page, await readLinkFor(email));
    await page.waitForURL(/\/create\/review/);

    await pressFinish(page);
    await expectRefused(page);
    expect(await rules()).toHaveLength(0);

    await openFileSection(page);
    await dialogOf(page).locator('input[type="file"]').setInputFiles(PICTURE);
    await expect(
      dialogOf(page).getByRole("img", { name: "Preview of uploaded file" }),
    ).toBeVisible();
    await dialogOf(page)
      .getByRole("button", { name: "Done", exact: true })
      .click();
    await dialogOf(page)
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await expect(dialogOf(page)).toHaveCount(0);

    await pressFinish(page);
    await page.waitForURL(/\/create\/completed/);
    const stored = await prisma.upload.findFirstOrThrow({ where: { userId } });
    const [rule, ...others] = await rules();
    expect(others).toEqual([]);
    const saved = JSON.stringify(rule!.document);
    expect(saved).toContain(`/api/uploads/${stored.id}`);
    expect(saved).not.toContain(address);
  });
});
