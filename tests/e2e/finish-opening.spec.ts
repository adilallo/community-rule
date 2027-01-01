import { expect, test } from "@playwright/test";
import invite from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import publish from "../../messages/en/create/reviewAndComplete/publish.json";
import { putDraft } from "./helpers";

const NAME = "Oak Street Garden";

test("Finish stays busy until the finished page opens", async ({ page }) => {
  let saves = 0;
  await page.route("**/api/rules", (route) => {
    saves++;
    return route.fulfill({ json: { rule: { id: "r0", title: NAME } } });
  });
  let openPage = () => {};
  const held = new Promise<void>((resolve) => (openPage = resolve));
  await page.route(/\/create\/completed\?/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, { title: NAME });
  await page.goto("/create/confirm-stakeholders", {
    waitUntil: "domcontentloaded",
  });
  await page
    .getByRole("button", { name: invite.finishWithoutInviting, exact: true })
    .click();
  await expect.poll(() => saves).toBe(1);

  const busy = page
    .getByRole("button", { name: publish.publishButtonPublishing })
    .first();
  // Long enough for a button that is free again after the save to show it.
  await page.waitForTimeout(1000);
  await expect(busy).toBeVisible();
  await busy.click({ force: true });
  await expect(
    page
      .getByRole("alert")
      .filter({ has: page.getByRole("button", { name: "Close" }) }),
  ).toHaveCount(0);

  openPage();
  await expect(page).toHaveURL(/\/create\/completed$/);
  await expect(
    page.getByRole("heading", { level: 1, name: NAME }),
  ).toBeVisible();
  expect(saves).toBe(1);
});
