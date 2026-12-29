import { expect, type BrowserContext, type Page } from "@playwright/test";
import { testWithStoredFiles as test } from "./helpers";

/**
 * One draft open in two tabs, on two steps. Unit tests have one tab and send
 * the browser's messages themselves, so an answer to an answer never comes.
 */
const DRAFT_KEY = "create-flow-anonymous";
const REV_KEY = "create-flow-anonymous-rev";
const DETAILS_KEY = "create-flow-core-value-details";
const LOGO = "/api/uploads/11111111-1111-4111-8111-111111111111";
const PIXEL =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const DRAFT = {
  title: "River Repair Club",
  communityContext: "We mend bikes.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
  },
};

type Counted = Window & { draftWrites: string[] };

const countWrites = (context: BrowserContext) =>
  context.addInitScript(
    (keys) => {
      const writes: string[] = [];
      Object.assign(window, { draftWrites: writes });
      const { setItem, removeItem } = Storage.prototype;
      Storage.prototype.setItem = function (key, value) {
        if (keys.includes(key)) writes.push(`${key}: ${value}`);
        setItem.call(this, key, value);
      };
      Storage.prototype.removeItem = function (key) {
        if (keys.includes(key)) writes.push(`${key} removed`);
        removeItem.call(this, key);
      };
    },
    [DRAFT_KEY, REV_KEY, DETAILS_KEY],
  );
const forgetWrites = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as Counted).draftWrites.length = 0;
  });
const lastWrites = (page: Page) =>
  page.evaluate(() => (window as unknown as Counted).draftWrites.slice(-3));

const browserDraft = (page: Page): Promise<Record<string, unknown>> =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
    DRAFT_KEY,
  );

for (const [name, step, logo] of [
  ["without a logo, on final review", "final-review", {}],
  [
    "with a logo, on the page to invite members",
    "confirm-stakeholders",
    { communityAvatarUrl: LOGO, communityAvatarFileName: "mill.png" },
  ],
] as const) {
  test(`two tabs leave the draft alone while nobody does anything, ${name}`, async ({
    page,
    context,
  }) => {
    await context.route(`**${LOGO}`, (route) =>
      route.fulfill({
        contentType: "image/png",
        body: Buffer.from(PIXEL, "base64"),
      }),
    );
    await countWrites(context);
    await page.goto("/learn", { waitUntil: "networkidle" });
    await page.evaluate(
      ([draftKey, revKey, draft]) => {
        localStorage.setItem(draftKey, draft);
        localStorage.setItem(revKey, String(Date.now()));
      },
      [DRAFT_KEY, REV_KEY, JSON.stringify({ ...DRAFT, ...logo })] as const,
    );
    await page.goto("/create/community-name", { waitUntil: "networkidle" });
    const nameBox = page.getByRole("textbox", {
      name: "Community name",
      exact: true,
    });
    await expect(nameBox).toHaveValue(DRAFT.title);
    const other = await context.newPage();
    await other.goto(`/create/${step}`, { waitUntil: "networkidle" });
    await expect(other.getByText(DRAFT.title).first()).toBeVisible();
    // Time to settle. Waiting for the color instead would hide the count: tabs
    // that answer each other lose it.
    await other.waitForTimeout(3000);

    await forgetWrites(page);
    await forgetWrites(other);
    const settled = await browserDraft(other);
    await other.waitForTimeout(3000);
    expect(await lastWrites(page)).toEqual([]);
    expect(await lastWrites(other)).toEqual([]);
    expect(settled).toMatchObject({ ...DRAFT, ...logo, currentStep: step });
    expect(settled.previewSurfaceColor).toBeTruthy();
    expect(await browserDraft(other)).toEqual(settled);

    // Words still reach the other tab, with the step they were typed on.
    await page.bringToFront();
    await nameBox.fill("Mill Lane Tenants");
    await expect(other.getByText("Mill Lane Tenants").first()).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await lastWrites(other)).toEqual([]);
    expect(await browserDraft(page)).toEqual({
      ...settled,
      title: "Mill Lane Tenants",
      currentStep: "community-name",
    });

    await other.bringToFront();
    await forgetWrites(page);
    await other.getByRole("button", { name: "Back", exact: true }).click();
    await expect(other).not.toHaveURL(new RegExp(`/${step}$`));
    await other.waitForTimeout(1000);
    expect(await browserDraft(other)).toMatchObject({
      title: "Mill Lane Tenants",
      currentStep: new URL(other.url()).pathname.split("/").pop(),
    });
    expect(await lastWrites(page)).toEqual([]);
    await expect(page).toHaveURL(/\/create\/community-name$/);
    await expect(nameBox).toHaveValue("Mill Lane Tenants");
  });
}
