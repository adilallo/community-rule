import { expect, test, type Page } from "@playwright/test";

const DRAFT_KEY = "create-flow-anonymous";
const account = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  communityLocation: "Boulder",
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedMaturityIds: ["established"],
  currentStep: "community-structure",
};
const ANSWER_AFTER_MS = 3000;

/** Someone signed in, on a browser with no draft, whose account answers late. */
async function signIn(page: Page, { failures = 0 } = {}) {
  const puts: Record<string, unknown>[] = [];
  let reads = 0;
  let draft: Record<string, unknown> = account;
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: { id: "user-1", email: "ana@example.org" } },
    }),
  );
  await page.route("**/api/drafts/me*", async (route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      draft = body.payload ?? body;
      puts.push(draft);
      await route.fulfill({
        json: { draft: { payload: draft, updatedAt: "2026-01-01T00:00:00Z" } },
      });
      return;
    }
    const failed = (reads += 1) <= failures;
    await new Promise((resolve) => setTimeout(resolve, ANSWER_AFTER_MS));
    // The page can be gone by now.
    await route
      .fulfill(
        failed
          ? { status: 500, json: { error: { code: "internal_error" } } }
          : {
              json: {
                draft: { payload: draft, updatedAt: "2026-01-01T00:00:00Z" },
              },
            },
      )
      .catch(() => {});
  });
  return puts;
}

const loading = (page: Page) => page.getByText("Loading your saved progress");
const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });
const askToLeave = (page: Page) =>
  page.getByRole("button", { name: "Exit", exact: true }).click();
const confirmSave = (page: Page) =>
  page
    .getByRole("dialog", { name: "Leave for now?" })
    .getByRole("button", { name: "Save your progress" })
    .click();
const stored = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
    DRAFT_KEY,
  );

test("a name typed before the account's draft arrives stays on top of it", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/create/community-name");
  await expect(loading(page)).toBeVisible();
  await nameBox(page).fill("River Repair Club");
  await expect(loading(page)).toBeHidden();

  await expect(nameBox(page)).toHaveValue("River Repair Club");
  await expect(page).toHaveURL(/community-name$/);
  await expect
    .poll(() => stored(page))
    .toMatchObject({
      ...account,
      title: "River Repair Club",
      currentStep: expect.any(String),
    });
});

test("a size picked before the account's draft arrives stays on top of it", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/create/community-size");
  await expect(loading(page)).toBeVisible();
  await page.getByRole("radio", { name: "1 member" }).click();
  await expect(loading(page)).toBeHidden();

  await expect(page.getByRole("radio", { name: "1 member" })).toBeChecked();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
  await expect(page).toHaveURL(/community-size$/);
  const { selectedCommunitySizeIds, ...rest } = await stored(page);
  expect(selectedCommunitySizeIds).toHaveLength(1);
  expect(selectedCommunitySizeIds).not.toEqual(
    account.selectedCommunitySizeIds,
  );
  expect(rest).toMatchObject({
    title: account.title,
    selectedMaturityIds: account.selectedMaturityIds,
  });
});

for (const order of ["before", "after"] as const) {
  test(`saving and leaving saves both when the account's draft arrives ${order} the answer to "Leave for now?"`, async ({
    page,
  }) => {
    const puts = await signIn(page);
    await page.goto("/create/community-size");
    await expect(loading(page)).toBeVisible();
    await page.getByRole("radio", { name: "1 member" }).click();
    await askToLeave(page);
    if (order === "before") await expect(loading(page)).toBeHidden();
    else await expect(loading(page)).toBeVisible();
    await confirmSave(page);
    await page.waitForURL((url) => url.pathname === "/");

    expect(puts).toHaveLength(1);
    const { selectedCommunitySizeIds: picked } = puts[0]!;
    expect(picked).toHaveLength(1);
    expect(picked).not.toEqual(account.selectedCommunitySizeIds);
    const both = {
      ...account,
      selectedCommunitySizeIds: picked,
      currentStep: "community-size",
    };
    expect(puts[0]).toMatchObject(both);

    expect(await stored(page)).toEqual({});
    await page.goto("/create/community-name");
    await expect(page).toHaveURL(/community-size$/);
    await expect(page.getByRole("radio", { name: "1 member" })).toBeChecked();
    await expect.poll(() => stored(page)).toMatchObject(both);
    expect(puts).toHaveLength(1);
  });
}

test("a failed load keeps the account's draft, and Try again brings it in", async ({
  page,
}) => {
  // The page's own load, then the one leaving with a save makes.
  const puts = await signIn(page, { failures: 2 });
  await page.goto("/create/community-size");
  await expect(loading(page)).toBeVisible();
  await page.getByRole("radio", { name: "1 member" }).click();
  const tryAgain = page.getByRole("button", { name: "Try again" });
  await expect(tryAgain).toBeVisible();

  await askToLeave(page);
  await confirmSave(page);
  await expect(page.getByText("Your changes did not save")).toBeVisible();
  await expect(page).toHaveURL(/community-size$/);
  expect(puts).toHaveLength(0);

  // One message at a time: the failed load is still there under this one.
  await expect(tryAgain).toBeHidden();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await tryAgain.click();
  await expect.poll(async () => (await stored(page)).title).toBe(account.title);
  await expect(page.getByRole("radio", { name: "1 member" })).toBeChecked();
});
