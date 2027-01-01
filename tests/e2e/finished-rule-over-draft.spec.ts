import { expect, type BrowserContext, type Page } from "@playwright/test";
import upload from "../../messages/en/components/logoUpload.json";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import finalReview from "../../messages/en/create/reviewAndComplete/finalReview.json";
import invite from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import firstStep from "../../messages/en/create/community/informational.json";
import question from "../../messages/en/components/draftQuestion.json";
import {
  browserDraft,
  putDraft,
  stageLogo,
  testWithStoredFiles as test,
} from "./helpers";

/**
 * Opening a finished Rule while this browser holds another draft, with what
 * unit tests replace: two tabs on one storage, and a file in IndexedDB.
 */
const OLD_LOGO = "/api/uploads/11111111-1111-4111-8111-111111111111";

const RULE = {
  id: "r0",
  title: "Fern Street Garden",
  summary: "We grow food together.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
  },
  finishedAt: "2026-12-01T10:00:00.000Z",
};
// Only a copy has the button to invite members, and it needs a login.
const COPY = { ...RULE, copiedFromTitle: "Oak Street Garden" };

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click();
const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });

async function logIn(pages: Page | BrowserContext) {
  await pages.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: { id: "u1", email: "ana@example.org" } },
    }),
  );
  await pages.route("**/api/drafts/me*", (route) =>
    route.fulfill({ json: { draft: null } }),
  );
}

async function writeName(page: Page, title: string) {
  await nameBox(page).fill(title);
  await expect.poll(() => browserDraft(page)).toMatchObject({ title });
}

for (const [purpose, button, rule, opened] of [
  ["edit", "Edit", RULE, /\/create\/edit-rule/],
  [
    "invite",
    completed.inviteYourMembers,
    COPY,
    /\/create\/confirm-stakeholders/,
  ],
] as const) {
  test(`${button} asks again about a draft another tab changed`, async ({
    page,
    context,
  }) => {
    if (rule === COPY) await logIn(context);
    const other = await context.newPage();
    await other.goto("/create/community-name", { waitUntil: "networkidle" });
    await writeName(other, "Mill Lane Tenants");

    await page.addInitScript(
      (stored) => sessionStorage.setItem("createFlow.lastPublished", stored),
      JSON.stringify(rule),
    );
    await page.goto("/create/completed", { waitUntil: "networkidle" });
    const copy = question[purpose];
    const dialog = page.getByRole("dialog", { name: copy.title });
    await press(page, button);
    await expect(dialog).toBeVisible();

    await other.bringToFront();
    await writeName(other, "River Repair Club");
    const newest = await browserDraft(other);

    await page.bringToFront();
    await dialog.getByRole("button", { name: copy.proceed }).click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/create\/completed$/);
    await dialog.getByRole("button", { name: question.keep }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/create\/completed$/);
    expect(await browserDraft(page)).toEqual(newest);

    await press(page, button);
    await dialog.getByRole("button", { name: copy.proceed }).click();
    await expect(page).toHaveURL(opened);
    await expect
      .poll(() => browserDraft(page))
      .toMatchObject({
        title: RULE.title,
        editingPublishedRuleId: RULE.id,
      });
  });
}

/** Finishes a Rule without a logo, in the database, and stays on it. */
async function finishRule(page: Page) {
  // Finishing is limited to 8 a minute from one address.
  const visitor = 1 + Math.floor(Math.random() * 250);
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `198.51.100.${visitor}`,
  });
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, {
    title: RULE.title,
    communityContext: RULE.summary,
    selectedCoreValueIds: ["ecology"],
    coreValuesChipsSnapshot: [
      { id: "ecology", label: "Ecology", state: "selected" },
    ],
    coreValueDetailsByChipId: {
      ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
    },
  });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await press(page, "Finish without inviting");
  await page.waitForURL(/\/create\/completed$/);
  await expect.poll(() => browserDraft(page)).toBeNull();
}

/** The name of the picture waiting in this browser, or null. */
const stagedLogo = (page: Page): Promise<string | null> =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("community-rule-pending-uploads", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("communityAvatar");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const found = db
            .transaction("communityAvatar")
            .objectStore("communityAvatar")
            .get("pending");
          found.onsuccess = () => {
            db.close();
            const value = found.result as File | { file: File } | undefined;
            resolve(value ? ("file" in value ? value.file : value).name : null);
          };
        };
      }),
  );

/** Saves the edit on `edit-rule` and returns the Rule the database now holds. */
async function saveChanges(page: Page) {
  await press(page, "Save changes");
  await page.waitForURL("**/create/completed?ruleId=**");
  const id = new URL(page.url()).searchParams.get("ruleId");
  // Read by the page itself: a request from the test has none of its cookies.
  const { rule } = await page.evaluate(
    async (ruleId) => (await fetch(`/api/rules/${ruleId}`)).json(),
    id,
  );
  expect(rule.title).toBe(RULE.title);
  return JSON.stringify(rule);
}

test("a draft's waiting logo stays with it on Cancel and off the Rule after it", async ({
  page,
}) => {
  await finishRule(page);
  await stageLogo(page);
  await page.goto("/create/community-upload", { waitUntil: "networkidle" });
  const preview = page.getByRole("img", { name: upload.previewAlt });
  await expect(preview).toBeVisible();
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ communityAvatarFileName: "mill.png" });

  await page.goto("/create/completed", { waitUntil: "networkidle" });
  const dialog = page.getByRole("dialog", { name: question.edit.title });
  await press(page, "Edit");
  await dialog.getByRole("button", { name: question.keep }).click();
  await expect(dialog).toBeHidden();
  expect(await stagedLogo(page)).toBe("mill.png");

  await press(page, "Edit");
  await dialog.getByRole("button", { name: question.edit.proceed }).click();
  await page.waitForURL("**/create/edit-rule");
  await expect.poll(() => stagedLogo(page)).toBeNull();
  await page.goto("/create/community-upload", { waitUntil: "networkidle" });
  await expect(preview).toHaveCount(0);
  await page.goto("/create/edit-rule", { waitUntil: "networkidle" });
  expect(await browserDraft(page)).not.toHaveProperty(
    "communityAvatarFileName",
  );
  expect(await saveChanges(page)).not.toMatch(/mill\.png|api\/uploads/);
});

test("a logo still on its way up in another tab stays off the Rule", async ({
  page,
  context,
}) => {
  await finishRule(page);

  const other = await context.newPage();
  let end = () => {};
  await other.route("**/api/uploads", async (route) => {
    await new Promise<void>((resolve) => (end = resolve));
    await route.fulfill({
      json: {
        url: OLD_LOGO,
        id: OLD_LOGO.split("/").pop(),
        mimeType: "image/png",
        byteLength: 70,
      },
    });
  });
  await other.goto("/learn", { waitUntil: "networkidle" });
  await putDraft(other, { title: "Mill Lane Tenants" });
  await other.goto("/create/community-upload", { waitUntil: "networkidle" });
  const started = other.waitForRequest("**/api/uploads");
  await other
    .locator('input[type="file"]')
    .setInputFiles("public/assets/marketing/avatar-1.png");
  await started;

  await page.bringToFront();
  await press(page, "Edit");
  await page
    .getByRole("dialog", { name: question.edit.title })
    .getByRole("button", { name: question.edit.proceed })
    .click();
  await page.waitForURL("**/create/edit-rule");
  await expect.poll(() => stagedLogo(page)).toBeNull();

  const answered = other.waitForResponse("**/api/uploads");
  end();
  await answered;
  await other.waitForTimeout(500);
  const draft = await browserDraft(page);
  expect(draft).toMatchObject({ title: RULE.title });
  expect(draft).not.toHaveProperty("communityAvatarUrl");
  expect(await saveChanges(page)).not.toContain("api/uploads");
});

/** Starts a new Rule in a second tab, beside a finished Rule open in the first. */
async function startAnotherDraft(context: BrowserContext) {
  const other = await context.newPage();
  await other.goto("/create/informational", { waitUntil: "networkidle" });
  await press(other, firstStep.startNew);
  await other
    .getByRole("dialog", { name: question.createRule.title })
    .getByRole("button", { name: question.createRule.proceed })
    .click();
  await expect
    .poll(async () => (await browserDraft(other))?.title)
    .toBeUndefined();
  await press(other, "Continue");
  await nameBox(other).fill("River Repair Club");

  // The first page has the time to answer, which is when it wrote its Rule.
  await other.waitForTimeout(1500);
  await expect(nameBox(other)).toHaveValue("River Repair Club");
  const draft = await browserDraft(other);
  expect(draft).toMatchObject({ title: "River Repair Club" });
  expect(draft).not.toHaveProperty("editingPublishedRuleId");
  return draft;
}

/** The page to invite members to a finished Rule, for someone logged in. */
async function openInvitePage(page: Page, context: BrowserContext) {
  await logIn(context);
  await page.addInitScript(
    (stored) => sessionStorage.setItem("createFlow.lastPublished", stored),
    JSON.stringify(COPY),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  await press(page, completed.inviteYourMembers);
  await expect(page).toHaveURL(/\/create\/confirm-stakeholders/);
}

for (const [where, purpose, button, opened] of [
  ["edit page", "edit", "Edit", /\/create\/edit-rule/],
  [
    "page to invite members",
    "invite",
    completed.inviteYourMembers,
    /\/create\/confirm-stakeholders/,
  ],
] as const) {
  test(`an open ${where} leaves the draft of another tab alone and goes to the finished Rule`, async ({
    page,
    context,
  }) => {
    if (purpose === "edit") {
      await finishRule(page);
      await press(page, button);
      await expect(page).toHaveURL(opened);
    } else {
      await openInvitePage(page, context);
    }
    await expect
      .poll(() => browserDraft(page))
      .toMatchObject({ title: RULE.title });

    const draft = await startAnotherDraft(context);
    await page.bringToFront();
    await expect(page).toHaveURL(/\/create\/completed$/);
    await page.waitForTimeout(500);
    expect(await browserDraft(page)).toEqual(draft);

    // Back must not open the page again that has just sent the person here.
    await page.goBack();
    await page.waitForTimeout(1000);
    await expect(page).not.toHaveURL(opened);
    expect(await browserDraft(page)).toEqual(draft);

    await page.goto("/create/completed", { waitUntil: "networkidle" });
    await press(page, button);
    await page
      .getByRole("dialog", { name: question[purpose].title })
      .getByRole("button", { name: question[purpose].proceed })
      .click();
    await expect(page).toHaveURL(opened);
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(opened);
    expect(await browserDraft(page)).toMatchObject({ title: RULE.title });
  });
}

test("changes that are not saved stay on the page beside the draft of another tab", async ({
  page,
  context,
}) => {
  await finishRule(page);
  await press(page, "Edit");
  await page.waitForURL("**/create/edit-rule");
  await press(page, `Edit ${RULE.title}`);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("Fern Street Farm");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ title: "Fern Street Farm" });

  const draft = await startAnotherDraft(context);
  await page.bringToFront();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/create\/edit-rule$/);
  await expect(
    page.getByRole("button", { name: "Edit Fern Street Farm", exact: true }),
  ).toBeVisible();
  expect(await browserDraft(page)).toEqual(draft);

  await press(page, "Save changes");
  await page.waitForURL("**/create/completed?ruleId=**");
  await expect(page.getByText("Fern Street Farm").first()).toBeVisible();
  expect(await browserDraft(page)).toEqual(draft);
});

test("the whole Rule still shows changes that are not saved beside the draft of another tab", async ({
  page,
  context,
}) => {
  await finishRule(page);
  await press(page, "Edit");
  await page.waitForURL("**/create/edit-rule");
  await press(page, `Edit ${RULE.title}`);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("Fern Street Farm");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("link", { name: finalReview.readWholeRule }).click();
  await page.waitForURL("**/create/read?reviewReturn=edit-rule");
  const name = page.getByRole("heading", { level: 1 });
  await expect(name).toHaveText("Fern Street Farm");

  const draft = await startAnotherDraft(context);
  await page.bringToFront();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/create\/read\?/);
  await expect(name).toHaveText("Fern Street Farm");
  expect(await browserDraft(page)).toEqual(draft);

  await page
    .getByRole("banner")
    .getByRole("button", { name: "Back", exact: true })
    .click();
  await page.waitForURL("**/create/edit-rule");
  await press(page, "Save changes");
  await page.waitForURL("**/create/completed?ruleId=**");
  await expect(page.getByText("Fern Street Farm").first()).toBeVisible();
  expect(await browserDraft(page)).toEqual(draft);
});

test("the logo asks before it drops an address that only this page holds", async ({
  page,
  context,
}) => {
  await openInvitePage(page, context);
  const address = page.getByRole("textbox", { name: invite.emailLabel });
  await address.fill("rosa@example.org");

  const draft = await startAnotherDraft(context);
  await page.bringToFront();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/create\/confirm-stakeholders/);
  await expect(address).toHaveValue("rosa@example.org");
  expect(await browserDraft(page)).toEqual(draft);

  const logo = page
    .getByRole("banner")
    .getByRole("link", { name: "CommunityRule" });
  const { title, keep, proceed } = question.unsentInvites;
  const dialog = page.getByRole("dialog", { name: title });
  await logo.click();
  await dialog.getByRole("button", { name: keep }).click();
  await expect(dialog).toBeHidden();
  await expect(address).toHaveValue("rosa@example.org");

  await logo.click();
  await dialog.getByRole("button", { name: proceed }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await browserDraft(page)).toEqual(draft);
});
