import { expect, test, type Page } from "@playwright/test";
import topNav from "../../messages/en/create/topNav.json";
import firstStep from "../../messages/en/create/community/informational.json";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import loginCopy from "../../messages/en/pages/login.json";

const { keep, createRule, template } = draftQuestion;
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  communityLocation: "Tucson, Arizona",
  selectedCommunicationMethodIds: ["signal"],
};
const TEMPLATE = "/create/review-template/consensus";

async function seedDraft(page: Page) {
  await page.addInitScript((seed) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(seed));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, DRAFT);
}

async function browserDraft(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() =>
    JSON.parse(window.localStorage.getItem("create-flow-anonymous") ?? "{}"),
  );
}

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const pressCreateRule = (page: Page) =>
  page.getByRole("link", { name: "Create rule", exact: true }).first().click();

async function expectDraftScreen(page: Page) {
  await expect(page).toHaveURL(/\/create\/informational$/);
  await expect(page.getByRole("heading", { name: DRAFT.title })).toBeVisible();
  await expect(page.getByText(firstStep.draftInBrowser)).toBeVisible();
}

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`at ${view.width}`, () => {
    test.use({ viewport: view });

    test("Create rule opens the draft, and only Start a new Rule asks about it", async ({
      page,
    }) => {
      await page.goto("/create/community-name", { waitUntil: "networkidle" });
      await page.getByRole("textbox").fill(DRAFT.title);
      await button(page, topNav.saveAndExit).click();
      await button(page, loginCopy.leaveWithoutEmail).click();
      await expect(page).toHaveURL(/\/$/);

      await pressCreateRule(page);
      await expectDraftScreen(page);
      await expect(page.getByRole("dialog")).toHaveCount(0);

      await button(page, firstStep.startNew).click();
      const question = page.getByRole("dialog", { name: createRule.title });
      await expect(question.getByText(createRule.description)).toBeVisible();
      const [first, second] = await question
        .getByRole("button", {
          name: new RegExp(`^(${keep}|${createRule.proceed})$`),
        })
        .all();
      await expect(first).toHaveText(keep);
      await expect(second).toHaveText(createRule.proceed);

      await first.click();
      await expect(question).toBeHidden();
      await page.reload({ waitUntil: "networkidle" });
      await expectDraftScreen(page);
      await button(page, "Continue").click();
      await expect(page).toHaveURL(/\/create\/community-name$/);
      await expect(page.getByRole("textbox")).toHaveValue(DRAFT.title);

      await page.goBack();
      await expectDraftScreen(page);
      await button(page, firstStep.startNew).click();
      await question
        .getByRole("button", { name: createRule.proceed, exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: firstStep.title }),
      ).toBeVisible();
      await expect(page).toHaveURL(/\/create\/informational$/);
      expect((await browserDraft(page)).title).toBeUndefined();
      await page.reload({ waitUntil: "networkidle" });
      await expect(
        page.getByRole("heading", { name: firstStep.title }),
      ).toBeVisible();
    });

    test("a story's Create rule opens the draft too", async ({ page }) => {
      await seedDraft(page);
      await page.goto("/use-cases/food-not-bombs", {
        waitUntil: "networkidle",
      });
      await page
        .getByRole("main")
        .getByRole("link", { name: "Create rule", exact: true })
        .click();
      await expectDraftScreen(page);
      expect(await browserDraft(page)).toMatchObject(DRAFT);
    });

    for (const [name, step] of [
      [template.useWithoutChanges, "community-name"],
      [template.customize, "core-values"],
    ]) {
      test(`${name} asks, then keeps the name and answers`, async ({
        page,
      }) => {
        await seedDraft(page);
        await page.goto(TEMPLATE, { waitUntil: "networkidle" });
        await button(page, name).click();
        const question = page.getByRole("dialog", { name: template.title });
        await expect(question.getByText(template.description)).toBeVisible();

        await button(page, keep).click();
        await expect(question).toBeHidden();
        await page.reload({ waitUntil: "networkidle" });
        expect(await browserDraft(page)).toMatchObject(DRAFT);

        await button(page, name).click();
        await question.getByRole("button", { name, exact: true }).click();
        if (name === template.customize) {
          await page
            .getByRole("dialog")
            .getByRole("button", { name: "Continue", exact: true })
            .click();
        }
        await expect(page).toHaveURL(new RegExp(`/create/${step}$`));
        await expect
          .poll(async () => (await browserDraft(page)).selectedCoreValueIds)
          .toHaveLength(3);

        await page.reload({ waitUntil: "networkidle" });
        const { selectedCommunicationMethodIds: picked, ...answers } = DRAFT;
        const kept = await browserDraft(page);
        expect(kept).toMatchObject(answers);
        expect(kept.selectedCommunicationMethodIds).not.toEqual(picked);
        await page.goto("/create/final-review");
        await expect(page.getByText(DRAFT.title).first()).toBeVisible();
      });
    }
  });
}

test("with no draft, Create rule and a template open at once", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await pressCreateRule(page);
  await expect(page).toHaveURL(/\/create\/informational$/);

  await page.goto(TEMPLATE, { waitUntil: "networkidle" });
  await button(page, template.useWithoutChanges).click();
  await expect(page).toHaveURL(/\/create\/community-name$/);
});
