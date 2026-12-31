import { expect, test, type Page } from "@playwright/test";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import invite from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import metadata from "../../messages/en/metadata.json";
import { putDraft } from "./helpers";

const RULE = {
  id: "r0",
  title: "Fern Street Garden",
  summary: "We grow food together.",
  document: {},
  finishedAt: "2026-12-01T10:00:00.000Z",
};
const withSiteName = (title: string) =>
  metadata.titleTemplate.replace("%s", title);
const RULE_TITLE = withSiteName("Fern Street Garden’s Rule");
const NO_RULE_TITLE = withSiteName(completed.noRuleTitle);

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().click();

/**
 * The title once it has not changed for a while. Next can send the title of
 * the address after the page itself, so a title that is right at first can
 * still be replaced, which a check that stops at the first match never sees.
 */
async function settledTitle(page: Page) {
  await page.waitForLoadState("networkidle");
  return page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        let title = document.title;
        let since = performance.now();
        const timer = setInterval(() => {
          if (document.title !== title) {
            title = document.title;
            since = performance.now();
          } else if (performance.now() - since > 1500) {
            clearInterval(timer);
            resolve(title);
          }
        }, 25);
      }),
  );
}

async function expectRuleInTab(page: Page) {
  await expect(page).toHaveURL(/\/create\/completed$/);
  await expect(
    page.getByRole("heading", { level: 1, name: RULE.title }),
  ).toBeVisible();
  expect(await settledTitle(page)).toBe(RULE_TITLE);
}

async function expectHomeInTab(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  expect(await settledTitle(page)).toBe(metadata.home.title);
}

test("the tab names the Rule after Finish, a reload, Back and Forward, and lets go of it on leaving", async ({
  page,
}) => {
  await page.route("**/api/rules", (route) =>
    route.fulfill({ json: { rule: { id: RULE.id, title: RULE.title } } }),
  );
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, {
    title: RULE.title,
    communityContext: RULE.summary,
    selectedCoreValueIds: ["ecology"],
    coreValuesChipsSnapshot: [
      { id: "ecology", label: "Ecology", state: "selected" },
    ],
  });
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await press(page, invite.finishWithoutInviting);
  await expectRuleInTab(page);

  await page.reload();
  await expectRuleInTab(page);

  await press(page, completed.done);
  await expectHomeInTab(page);

  await page.goBack();
  await expectRuleInTab(page);
  await page.goForward();
  await expectHomeInTab(page);

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Learn", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/learn$/);
  expect(await settledTitle(page)).toBe(withSiteName(metadata.learn.title));
});

test("the tab names the Rule when its page is opened directly", async ({
  page,
}) => {
  await page.addInitScript(
    (rule) => sessionStorage.setItem("createFlow.lastPublished", rule),
    JSON.stringify(RULE),
  );
  await page.goto("/create/completed");
  await expectRuleInTab(page);
});

test("a tab with no finished Rule says so, also after a reload", async ({
  page,
}) => {
  await page.goto("/create/completed");
  await expect(
    page.getByRole("heading", { level: 1, name: completed.noRuleTitle }),
  ).toBeVisible();
  expect(await settledTitle(page)).toBe(NO_RULE_TITLE);
  await page.reload();
  expect(await settledTitle(page)).toBe(NO_RULE_TITLE);
});
