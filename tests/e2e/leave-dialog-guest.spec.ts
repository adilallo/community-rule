import { test, expect, type Page } from "@playwright/test";
import topNav from "../../messages/en/create/topNav.json";

const DRAFT = { title: "Oak Street Garden" };

async function openLeaveDialogAsGuest(page: Page) {
  await page.addInitScript((draft) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, DRAFT);
  await page.goto("/create/community-name");
  await expect(page.getByRole("textbox").first()).toHaveValue(DRAFT.title);
  await page.getByRole("button", { name: topNav.exit, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: topNav.leaveConfirmTitle });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function browserDraftTitle(page: Page): Promise<unknown> {
  return page.evaluate(
    () =>
      JSON.parse(window.localStorage.getItem("create-flow-anonymous") ?? "{}")
        .title,
  );
}

test.describe("Leave dialog for a guest", () => {
  test("Leave goes home and keeps the answers in the browser", async ({
    page,
  }) => {
    const dialog = await openLeaveDialogAsGuest(page);
    await dialog
      .getByRole("button", { name: topNav.leaveConfirmProceed, exact: true })
      .click();
    await expect(page).toHaveURL(/\/$/);
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);
  });

  test("Save your progress opens that step and keeps the answers", async ({
    page,
  }) => {
    const dialog = await openLeaveDialogAsGuest(page);
    await dialog
      .getByRole("button", { name: topNav.leaveConfirmSaveProgress })
      .click();
    await expect(page).toHaveURL(/\/create\/community-save/);
    await expect(
      page.getByRole("heading", { name: "Save your progress" }),
    ).toBeVisible();
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);
  });

  test("Exit pressed before the session answers still opens the dialog", async ({
    page,
  }) => {
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.route("**/api/auth/session", async (route) => {
      await held;
      await route.continue();
    });
    const asked = page.waitForRequest("**/api/auth/session");
    await page.goto("/create/community-name");
    await asked;
    await page.getByRole("button", { name: topNav.exit, exact: true }).click();
    answer();
    await expect(
      page.getByRole("dialog", { name: topNav.leaveConfirmTitle }),
    ).toBeVisible();
  });
});
