import {
  expect,
  test as base,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import upload from "../../messages/en/create/community/communityUpload.json";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import question from "../../messages/en/components/draftQuestion.json";

const test = base.extend({
  // A private WebKit window cannot keep a file in IndexedDB, and that is the
  // only kind the usual `context` opens.
  context: async ({ context, browserName, playwright }, provide, testInfo) => {
    if (browserName !== "webkit") return provide(context);
    const lasting = await playwright.webkit.launchPersistentContext(
      "",
      testInfo.project.use,
    );
    await provide(lasting);
    await lasting.close();
  },
});

/**
 * Opening a finished Rule while this browser holds another draft, with what
 * unit tests replace: two tabs on one storage, and a file in IndexedDB.
 */
const DRAFT_KEY = "create-flow-anonymous";
const OLD_LOGO = "/api/uploads/11111111-1111-4111-8111-111111111111";
const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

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

type Draft = Record<string, unknown>;

const browserDraft = (page: Page): Promise<Draft | null> =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
    DRAFT_KEY,
  );
const putInBrowser = (page: Page, draft: Draft) =>
  page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [DRAFT_KEY, JSON.stringify(draft)],
  );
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
  await putInBrowser(page, {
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

/** A picture waiting for its upload, picked for the draft now in this browser. */
const stageLogo = (page: Page) =>
  page.evaluate(
    (base64) =>
      new Promise<void>((resolve, reject) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const file = new File([bytes], "mill.png", { type: "image/png" });
        const request = indexedDB.open("community-rule-pending-uploads", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("communityAvatar");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const write = db.transaction("communityAvatar", "readwrite");
          write.objectStore("communityAvatar").put(
            {
              file,
              draft: localStorage.getItem("create-flow-logo-draft") ?? "",
            },
            "pending",
          );
          write.onerror = () => reject(write.error);
          write.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
    ONE_PIXEL_PNG,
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
  await logIn(other);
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
  await putInBrowser(other, { title: "Mill Lane Tenants" });
  await stageLogo(other);
  const started = other.waitForRequest("**/api/uploads");
  await other.goto("/create/community-name");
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
