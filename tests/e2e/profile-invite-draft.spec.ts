import { expect, test, type Page } from "@playwright/test";
import copy from "../../messages/en/components/draftQuestion.json";

const at = "2026-12-01T10:00:00.000Z";
const RULE = {
  id: "r1",
  title: "Oak Street Garden",
  summary: "We grow food on a shared lot.",
  createdAt: at,
  updatedAt: at,
};
const DOCUMENT = {
  coreValues: [
    { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
  ],
};
const DRAFT = {
  title: "Mill Lane Tenants",
  communityContext: "We share one stairwell.",
  selectedCommunitySizeIds: ["1"],
  currentStep: "community-context",
};

/** Returns the methods the page used on the account's draft. */
async function openProfile(page: Page, accountDraft: object | null) {
  const calls: string[] = [];
  const replies: Record<string, unknown> = {
    "auth/session": { user: { id: "u1", email: "ana@example.org" } },
    "rules/me": { rules: [{ ...RULE, role: "owner", logoUrl: null }] },
    "rules/r1/stakeholders": { stakeholders: [] },
    "rules/r1": { rule: { ...RULE, document: DOCUMENT }, viewerIsOwner: true },
  };
  for (const [path, body] of Object.entries(replies)) {
    await page.route(`**/api/${path}`, (route) =>
      route.fulfill({ json: body }),
    );
  }
  await page.route("**/api/drafts/me*", (route) => {
    calls.push(route.request().method());
    return route.fulfill({
      json: {
        draft: accountDraft && { payload: accountDraft, updatedAt: at },
      },
    });
  });
  await page.goto("/profile");
  return calls;
}

const browserDraft = (page: Page): Promise<Record<string, unknown> | null> =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "null"),
  );
const putInBrowser = (page: Page) =>
  page.evaluate(
    (draft) => localStorage.setItem("create-flow-anonymous", draft),
    JSON.stringify(DRAFT),
  );
const pressInvite = (page: Page) =>
  page
    .getByRole("button", { name: `Invite your members to ${RULE.title}` })
    .click();

async function expectOnlyTheRule(page: Page) {
  await expect(page).toHaveURL(/confirm-stakeholders/);
  // A second visit is when a draft from the account would be mixed in.
  await page.reload({ waitUntil: "networkidle" });
  const draft = await browserDraft(page);
  expect(draft).toMatchObject({
    title: RULE.title,
    editingPublishedRuleId: RULE.id,
  });
  expect(JSON.stringify(draft)).not.toContain(DRAFT.communityContext);
  expect(draft).not.toHaveProperty("selectedCommunitySizeIds");
}

test("Invite your members asks before it deletes a draft", async ({ page }) => {
  const calls = await openProfile(page, null);
  await putInBrowser(page);
  await pressInvite(page);

  const dialog = page.getByRole("dialog", { name: copy.invite.title });
  await expect(dialog).toContainText(copy.invite.description);
  await dialog.getByRole("button", { name: copy.keep }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/profile$/);
  expect(await browserDraft(page)).toEqual(DRAFT);

  await pressInvite(page);
  await dialog.getByRole("button", { name: copy.invite.proceed }).click();
  await expectOnlyTheRule(page);
  expect(calls.filter((method) => method !== "GET")).toEqual([]);
});

for (const where of ["only in the account", "the same in both"] as const) {
  test(`Invite your members does not ask when the draft is ${where}`, async ({
    page,
  }) => {
    const calls = await openProfile(page, DRAFT);
    if (where === "the same in both") await putInBrowser(page);
    await pressInvite(page);
    await expectOnlyTheRule(page);
    expect(calls.filter((method) => method !== "GET")).toEqual([]);
  });
}

test("Invite your members asks again about a draft another tab wrote", async ({
  page,
  context,
}) => {
  await openProfile(page, null);
  await putInBrowser(page);
  await pressInvite(page);
  const dialog = page.getByRole("dialog", { name: copy.invite.title });
  await expect(dialog).toBeVisible();

  const other = await context.newPage();
  await other.goto("/create/community-name", { waitUntil: "networkidle" });
  await other
    .getByRole("textbox", { name: "Community name", exact: true })
    .fill("River Repair Club");
  await expect
    .poll(() => browserDraft(other))
    .toMatchObject({ title: "River Repair Club" });
  const newest = await browserDraft(other);

  await page.bringToFront();
  await dialog.getByRole("button", { name: copy.invite.proceed }).click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/profile$/);
  await dialog.getByRole("button", { name: copy.keep }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/profile$/);
  expect(await browserDraft(page)).toEqual(newest);
});
