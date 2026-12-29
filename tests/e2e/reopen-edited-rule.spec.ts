import { expect, test, type Page } from "@playwright/test";
import questions from "../../messages/en/components/draftQuestion.json";
import copy from "../../messages/en/create/draftHydration.json";
import topNav from "../../messages/en/create/topNav.json";
import loginCopy from "../../messages/en/pages/login.json";
import { confirmLink, readLinkFor, serverLog } from "./helpers";

/**
 * Coming back to a finished Rule with unsaved changes. Every test logs an
 * invented person in by email and finishes a Rule of their own, so it needs a
 * throwaway local server.
 */
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
  },
};
const CHANGED = "Fern Street Farm";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const save = (page: Page) => button(page, "Save changes");
const message = (page: Page, title: string) =>
  page.getByText(title, { exact: true });
const nameOnPage = (page: Page) =>
  page.locator("[data-create-flow-main]").getByText(CHANGED).first();

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

/** Asked by the page itself: a request from the test has none of its cookies. */
const api = (page: Page, path: string, method = "GET", body?: unknown) =>
  page.evaluate(
    async ([to, how, what]) => {
      const res = await fetch(to, {
        method: how,
        ...(what
          ? { body: what, headers: { "content-type": "application/json" } }
          : {}),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null };
    },
    [path, method, body ? JSON.stringify(body) : ""],
  );

const browserDraft = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "null"),
  );

const accountDraft = async (page: Page) =>
  (await api(page, "/api/drafts/me")).body.draft?.payload ?? null;

/** Every request from this tab that changes the Rule or deletes the account's draft. */
function changesSent(page: Page, ruleId: string): string[] {
  const sent: string[] = [];
  page.on("request", (request) => {
    const what = `${request.method()} ${new URL(request.url()).pathname}`;
    if (
      what === `PATCH /api/rules/${ruleId}` ||
      what === "DELETE /api/drafts/me"
    ) {
      sent.push(what);
    }
  });
  return sent;
}

async function logIn(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').first().fill(email);
  await button(page, loginCopy.sendMagicLink).click();
  await confirmLink(page, await readLinkFor(email));
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);
}

/** Finishes a Rule and changes its name without saving. Returns the Rule's id. */
async function startAnEdit(page: Page): Promise<string> {
  await page.goto("/learn", { waitUntil: "networkidle" });
  await page.evaluate(
    (draft) => localStorage.setItem("create-flow-anonymous", draft),
    JSON.stringify(DRAFT),
  );
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await settle(page);
  await button(page, "Finish without inviting").click();
  await page.waitForURL(/\/create\/completed/);
  await settle(page);
  await button(page, "Edit").click();
  await page.waitForURL("**/create/edit-rule");
  await rename(page, DRAFT.title, CHANGED);
  await expect.poll(() => browserDraft(page)).toMatchObject({ title: CHANGED });
  return (await browserDraft(page)).editingPublishedRuleId;
}

async function rename(page: Page, from: string, to: string) {
  await settle(page);
  await button(page, `Edit ${from}`).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(to);
  await button(page, "Save").click();
  await expect(dialog).toBeHidden();
}

/** Leaves the changes only in the account, as a browser they never used has it. */
async function moveToAnotherDevice(page: Page) {
  const payload = await browserDraft(page);
  const put = await api(page, "/api/drafts/me", "PUT", { payload });
  expect(put.status).toBe(200);
  await page.goto("/learn", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

async function continueFromProfile(page: Page) {
  await page.goto("/profile", { waitUntil: "networkidle" });
  await button(page, `Continue ${CHANGED}`).click();
  await page.waitForURL("**/create/edit-rule");
}

test.describe("coming back to changes to a finished Rule", () => {
  test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

  let email = "";
  test.beforeEach(async ({ context }, testInfo) => {
    const stamp = `${testInfo.project.name}-${testInfo.line}-${Date.now()}`;
    email = `maya-${stamp}@example.org`.toLowerCase();
    await context.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
  });

  test("the emailed link opens the changes in a new tab, and a save in the first tab has them", async ({
    page,
    context,
  }) => {
    // One login mail a minute goes to one address.
    test.setTimeout(180_000);
    await logIn(page, email);
    const mailed = Date.now();
    const ruleId = await startAnEdit(page);

    await context.clearCookies();
    await save(page).click();
    const login = page.getByRole("dialog");
    await login.locator('input[type="email"]').fill(email);
    await page.waitForTimeout(Math.max(0, mailed + 62_000 - Date.now()));
    const first = await readLinkFor(email);
    await login.getByRole("button", { name: loginCopy.sendMagicLink }).click();
    let link = first;
    await expect
      .poll(async () => {
        link = await readLinkFor(email);
        return link === first;
      })
      .toBe(false);

    const second = await context.newPage();
    await confirmLink(second, link);
    await second.waitForURL("**/create/edit-rule**");
    await expect(nameOnPage(second)).toBeVisible();
    await expect(save(second)).toBeEnabled();
    await settle(second);
    await expect(second).toHaveURL(/\/create\/edit-rule/);
    await second.reload({ waitUntil: "networkidle" });
    await expect(nameOnPage(second)).toBeVisible();
    await expect(message(second, copy.ruleNewerTitle)).toHaveCount(0);

    await page.bringToFront();
    await page.reload({ waitUntil: "networkidle" });
    await expect(nameOnPage(page)).toBeVisible();
    await save(page).click();
    await page.waitForURL(/\/create\/completed/);
    const { body } = await api(page, `/api/rules/${ruleId}`);
    expect(body.rule.title).toBe(CHANGED);
    await expect.poll(() => accountDraft(page)).toBeNull();

    // Its own copy of the Rule is older than the save.
    await second.bringToFront();
    await second.reload({ waitUntil: "networkidle" });
    await expect(nameOnPage(second)).toBeVisible();
  });

  test("Continue on Profile opens them, a failed load keeps them, and a newer Rule is named", async ({
    page,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    await moveToAnotherDevice(page);

    await page.route(`**/api/rules/${ruleId}`, (route) =>
      route.fulfill({ status: 503, json: {} }),
    );
    await continueFromProfile(page);
    await expect(message(page, copy.ruleNotLoadedTitle)).toBeVisible();
    await expect(save(page)).toBeDisabled();
    await page.unroute(`**/api/rules/${ruleId}`);
    await button(page, copy.loadFailedRetry).click();
    await expect(save(page)).toBeEnabled();
    await expect(nameOnPage(page)).toBeVisible();
    await expect(message(page, copy.ruleNewerTitle)).toHaveCount(0);

    const agreed = await api(page, `/api/rules/${ruleId}/agreement`, "PATCH", {
      date: "25 April 2027",
      how: "Show of hands",
    });
    expect(agreed.status).toBe(200);
    await page.reload({ waitUntil: "networkidle" });
    await expect(save(page)).toBeEnabled();
    await settle(page);
    await expect(message(page, copy.ruleNewerTitle)).toHaveCount(0);

    const { rule } = (await api(page, `/api/rules/${ruleId}`)).body;
    const elsewhere = await api(page, `/api/rules/${ruleId}`, "PATCH", {
      title: "Fern Street Beds",
      summary: rule.summary,
      document: rule.document,
    });
    expect(elsewhere.status).toBe(200);
    await page.reload({ waitUntil: "networkidle" });
    await expect(message(page, copy.ruleNewerTitle)).toBeVisible();
    await expect(nameOnPage(page)).toBeVisible();

    await save(page).click();
    await page.waitForURL(/\/create\/completed/);
    await settle(page);
    await button(page, "Edit").click();
    await page.waitForURL("**/create/edit-rule");
    await rename(page, CHANGED, "Fern Street Orchard");
    await page.reload({ waitUntil: "networkidle" });
    await expect(save(page)).toBeEnabled();
    await settle(page);
    await expect(message(page, copy.ruleNewerTitle)).toHaveCount(0);
  });

  test("Leave drops them from the account too, and the Rule stays as it was", async ({
    page,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    await moveToAnotherDevice(page);
    await continueFromProfile(page);
    await expect(save(page)).toBeEnabled();
    await settle(page);

    await button(page, "Cancel").click();
    await page
      .getByRole("dialog", { name: questions.leaveEdit.title })
      .getByRole("button", { name: questions.leaveEdit.proceed, exact: true })
      .click();
    await page.waitForURL(/\/create\/completed/);
    await expect.poll(() => accountDraft(page)).toBeNull();
    expect(await browserDraft(page)).toBeNull();
    const { body } = await api(page, `/api/rules/${ruleId}`);
    expect(body.rule.title).toBe(DRAFT.title);
  });

  test("Save and exit on the last step sends nothing until the Rule was checked", async ({
    page,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    await moveToAnotherDevice(page);
    await continueFromProfile(page);
    await expect(save(page)).toBeEnabled();
    await settle(page);

    const sent = changesSent(page, ruleId);
    let asked = 0;
    let giveUp = () => {};
    const waiting = new Promise<void>((resolve) => {
      giveUp = resolve;
    });
    await page.route(`**/api/rules/${ruleId}`, async (route) => {
      asked += 1;
      await waiting;
      await route.fulfill({ status: 503, json: {} });
    });
    await page.goto("/create/final-review");
    await expect(nameOnPage(page)).toBeVisible();
    await expect.poll(() => asked).toBeGreaterThan(0);
    await button(page, topNav.saveAndExit).click();
    await page.waitForTimeout(1_000);
    expect(sent).toEqual([]);

    giveUp();
    await expect(message(page, copy.ruleNotLoadedTitle)).toBeVisible();
    await settle(page);
    expect(sent).toEqual([]);
    await expect(page).toHaveURL(/\/create\/final-review/);
    expect(await accountDraft(page)).toMatchObject({ title: CHANGED });

    await page.unroute(`**/api/rules/${ruleId}`);
    await button(page, copy.loadFailedRetry).click();
    await expect(message(page, copy.ruleNotLoadedTitle)).toHaveCount(0);
    await settle(page);
    expect(sent).toEqual([]);
    await button(page, topNav.saveAndExit).click();
    await expect(page).toHaveURL(/\/$/);
    const { body } = await api(page, `/api/rules/${ruleId}`);
    expect(body.rule.title).toBe(CHANGED);
    await expect.poll(() => accountDraft(page)).toBeNull();
    expect(sent).toEqual([
      `PATCH /api/rules/${ruleId}`,
      "DELETE /api/drafts/me",
    ]);
  });

  test("a tab left open warns before it replaces what was saved on another device", async ({
    page,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    const nameOfRule = async () =>
      (await api(page, `/api/rules/${ruleId}`)).body.rule.title;

    // Not from a second tab: tabs of one browser take over each other's draft.
    const { rule } = (await api(page, `/api/rules/${ruleId}`)).body;
    const elsewhere = await api(page, `/api/rules/${ruleId}`, "PATCH", {
      title: "Fern Street Beds",
      summary: rule.summary,
      document: rule.document,
    });
    expect(elsewhere.status).toBe(200);

    const sent = changesSent(page, ruleId);
    await expect(message(page, copy.ruleNewerTitle)).toHaveCount(0);
    await save(page).click();
    await expect(message(page, copy.ruleNewerTitle)).toBeVisible();
    await settle(page);
    expect(sent).toEqual([]);
    expect(await nameOfRule()).toBe("Fern Street Beds");
    await expect(nameOnPage(page)).toBeVisible();

    await save(page).click();
    await page.waitForURL(/\/create\/completed/);
    expect(await nameOfRule()).toBe(CHANGED);
  });

  test("a deleted Rule leaves the changes alone until they are used for a new one", async ({
    page,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    await moveToAnotherDevice(page);
    expect((await api(page, `/api/rules/${ruleId}`, "DELETE")).status).toBe(
      200,
    );

    await continueFromProfile(page);
    await expect(message(page, copy.ruleClosedTitle)).toBeVisible();
    await expect(save(page)).toBeDisabled();
    await page.reload({ waitUntil: "networkidle" });
    await expect(message(page, copy.ruleClosedTitle)).toBeVisible();
    expect(await browserDraft(page)).toMatchObject({
      title: CHANGED,
      editingPublishedRuleId: ruleId,
    });

    await button(page, copy.ruleClosedUseForNewRule).click();
    await page.waitForURL("**/create/final-review");
    await expect(nameOnPage(page)).toBeVisible();
    const draft = await browserDraft(page);
    expect(draft.title).toBe(CHANGED);
    expect(draft).not.toHaveProperty("editingPublishedRuleId");
    expect(draft).not.toHaveProperty("editingRuleVersion");
  });

  test("with the wrong one of two addresses nothing is lost, and the right one still saves", async ({
    page,
    context,
  }) => {
    await logIn(page, email);
    const ruleId = await startAnEdit(page);
    const cookies = await context.cookies();
    await context.clearCookies();
    await page.evaluate(() => sessionStorage.clear());

    // Another tab, so the tab with the edit stays as the person left it.
    const other = await context.newPage();
    await logIn(other, `work-${email}`);
    await other.close();
    await page.reload({ waitUntil: "networkidle" });
    await expect(message(page, copy.ruleClosedTitle)).toBeVisible();
    await expect(save(page)).toBeDisabled();
    expect(await browserDraft(page)).toMatchObject({
      title: CHANGED,
      editingPublishedRuleId: ruleId,
    });

    await context.clearCookies();
    await context.addCookies(cookies);
    await page.reload({ waitUntil: "networkidle" });
    await expect(save(page)).toBeEnabled();
    await save(page).click();
    await page.waitForURL(/\/create\/completed/);
    const { body } = await api(page, `/api/rules/${ruleId}`);
    expect(body.rule.title).toBe(CHANGED);
  });
});
