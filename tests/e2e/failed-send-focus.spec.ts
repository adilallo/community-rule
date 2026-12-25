import { test, expect, type Page } from "@playwright/test";
import communitySave from "../../messages/en/create/community/communitySave.json";
import login from "../../messages/en/pages/login.json";

/** Only a real browser drops focus when the pressed button is disabled. */
async function focusIsOnThePage(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      document.activeElement === null ||
      document.activeElement === document.body,
  );
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/magic-link/request", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: "{}",
    });
  });
});

test("a failed send on Save your progress does not drop focus", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Oak Street Garden" }),
    );
  });
  await page.goto("/create/community-upload");
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.locator('input[type="email"]').fill("ana@example.org");
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText(communitySave.sendError)).toBeVisible();
  expect(await focusIsOnThePage(page)).toBe(false);
});

test("a failed send on the login page does not drop focus", async ({
  page,
}) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill("ana@example.org");
  await page.getByRole("button", { name: login.sendMagicLink }).click();
  await expect(page.getByText(login.errors.sendFailed)).toBeVisible();
  expect(await focusIsOnThePage(page)).toBe(false);
});
