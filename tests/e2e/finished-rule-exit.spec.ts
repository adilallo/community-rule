import { expect, test, type Page } from "@playwright/test";
import topNav from "../../messages/en/create/topNav.json";

// Finish copies the empty fields of a card into the Rule too.
const CARD_WORDS = {
  corePrinciple: "We write it down.",
  logisticsAdmin: "",
  codeOfConduct: "",
};
const FINISHED = {
  id: "r0",
  title: "Fern Street Garden",
  summary: "We grow food together.",
  document: {
    communityAvatarUrl: "/api/uploads/garden",
    methodSelections: {
      communication: [
        {
          id: "signal",
          label: "Signal",
          sections: CARD_WORDS,
        },
      ],
    },
  },
  finishedAt: "2026-12-01T10:00:00.000Z",
};
const DRAFT = "River Repair Club";
const SAVE_ID = "save-1";

/** Opens the finished Rule in this tab only: other tabs do not have it. */
async function openFinishedRule(page: Page) {
  await page.addInitScript(
    (rule) => sessionStorage.setItem("createFlow.lastPublished", rule),
    JSON.stringify(FINISHED),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
}

const nameBox = (page: Page) =>
  page.getByRole("textbox", { name: "Community name", exact: true });
const browserDraft = (page: Page): Promise<Record<string, unknown> | null> =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "null"),
  );

async function writeDraft(page: Page) {
  await page.goto("/create/community-name", { waitUntil: "networkidle" });
  await nameBox(page).fill(DRAFT);
  await expect.poll(() => browserDraft(page)).toMatchObject({ title: DRAFT });
}

/** On a phone the buttons of the top bar are in its menu. */
async function press(page: Page, name: string) {
  const button = page.getByRole("button", { name, exact: true });
  const more = page.getByRole("button", { name: topNav.moreOptionsAriaLabel });
  await expect(button.or(more).first()).toBeVisible();
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole("menuitem", { name, exact: true }).click();
  } else {
    await button.click();
  }
}

async function exitFinishedRule(page: Page) {
  await page.bringToFront();
  await press(page, topNav.exit);
  await expect(page).toHaveURL(/\/$/);
}

test("leaving a finished Rule keeps a guest's draft from another tab", async ({
  page,
  context,
}) => {
  await openFinishedRule(page);
  const other = await context.newPage();
  await writeDraft(other);
  await other.evaluate(
    (id) => localStorage.setItem("create-flow-transfer-pending", id),
    SAVE_ID,
  );

  await exitFinishedRule(page);

  expect(await browserDraft(page)).toMatchObject({ title: DRAFT });
  // The link in the save email only works while the browser remembers its id.
  expect(
    await page.evaluate(() =>
      localStorage.getItem("create-flow-transfer-pending"),
    ),
  ).toBe(SAVE_ID);
  await other.reload();
  await expect(nameBox(other)).toHaveValue(DRAFT);
});

test("leaving a finished Rule keeps a draft whose tab was closed", async ({
  page,
  context,
}) => {
  await openFinishedRule(page);
  const other = await context.newPage();
  await writeDraft(other);
  await other.close();

  await exitFinishedRule(page);

  await page.goto("/create/community-name");
  await expect(nameBox(page)).toHaveValue(DRAFT);
});

test("leaving a finished Rule keeps a draft written in the same tab", async ({
  page,
}) => {
  await openFinishedRule(page);
  await writeDraft(page);
  await page.goto("/create/completed", { waitUntil: "networkidle" });

  await exitFinishedRule(page);

  expect(await browserDraft(page)).toMatchObject({ title: DRAFT });
});

test("signed in, leaving a finished Rule keeps what the account does not have yet", async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  await context.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "ana@example.org" } } }),
  );
  await context.route("**/api/drafts/me*", (route) => {
    calls.push(route.request().method());
    return route.fulfill({
      json: {
        draft: {
          payload: { title: "River Repair", currentStep: "community-name" },
          updatedAt: "2026-12-01T10:00:00.000Z",
        },
      },
    });
  });
  await openFinishedRule(page);
  const other = await context.newPage();
  await writeDraft(other);

  await exitFinishedRule(page);

  expect(await browserDraft(page)).toMatchObject({ title: DRAFT });
  await other.reload();
  await expect(nameBox(other)).toHaveValue(DRAFT);
  expect(calls.filter((method) => method !== "GET")).toEqual([]);
});

test("leaving a finished Rule still clears the edit of that Rule", async ({
  page,
}) => {
  await openFinishedRule(page);
  await press(page, topNav.edit);
  await expect(page).toHaveURL(/final-review/);
  await expect
    .poll(() => browserDraft(page))
    .toMatchObject({ editingPublishedRuleId: FINISHED.id });
  await page.goBack();
  await expect(page).toHaveURL(/completed/);

  await exitFinishedRule(page);

  expect(await browserDraft(page)).toBeNull();
});

for (const [what, logo, left] of [
  ["clears the draft it was made from", "/api/uploads/garden", null],
  [
    "keeps a draft with only another logo",
    "/api/uploads/river",
    { communityAvatarUrl: "/api/uploads/river" },
  ],
] as const) {
  test(`leaving a finished Rule ${what}`, async ({ page }) => {
    await openFinishedRule(page);
    await page.evaluate(
      (draft) => localStorage.setItem("create-flow-anonymous", draft),
      JSON.stringify({
        title: FINISHED.title,
        communityContext: FINISHED.summary,
        selectedCommunicationMethodIds: ["signal"],
        communicationMethodDetailsById: {
          signal: CARD_WORDS,
        },
        summary: FINISHED.summary,
        communityAvatarUrl: logo,
        communityAvatarFileName: "logo.png",
      }),
    );

    await exitFinishedRule(page);

    const draft = await browserDraft(page);
    if (left) expect(draft).toMatchObject(left);
    else expect(draft).toBeNull();
  });
}
