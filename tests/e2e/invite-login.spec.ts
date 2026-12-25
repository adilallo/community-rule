import { expect, test, type Page } from "@playwright/test";
import inviteCopy from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import loginCopy from "../../messages/en/pages/login.json";
import { confirmLink, readLinkFor, serverLog } from "./helpers";

const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
};

const addressBox = (page: Page) =>
  page.getByRole("textbox", { name: inviteCopy.emailLabel });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function openInviteStep(page: Page) {
  await page.addInitScript((draft) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, DRAFT);
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await expect(addressBox(page)).toBeVisible();
}

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`inviting without a login at ${view.width}`, () => {
    test.use({ viewport: view });

    test("a wrong address left in the box asks for no login", async ({
      page,
    }) => {
      await openInviteStep(page);
      await addressBox(page).fill("sam at example");
      await button(page, inviteCopy.sendInvitations).click();
      await expect(page.getByText(inviteCopy.invalidEmail)).toBeVisible();
      await expect(addressBox(page)).toHaveValue("sam at example");
      await expect(addressBox(page)).toBeFocused();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("Finish without inviting needs no login and sends nothing", async ({
      page,
    }) => {
      let sent: { stakeholderEmails?: string[] } | undefined;
      await page.route("**/api/rules", (route) => {
        sent = route.request().postDataJSON();
        return route.fulfill({ status: 500, json: {} });
      });
      await openInviteStep(page);
      await addressBox(page).fill("sam@example.org");
      await button(page, inviteCopy.finishWithoutInviting).click();
      await expect.poll(() => sent).toBeTruthy();
      expect(sent?.stakeholderEmails).toBeUndefined();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  });
}

/** Sends real mail to the local log, so only on a throwaway local server. */
test.describe("inviting with a login by email", () => {
  test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

  test("two addresses, one of them not added yet, are invited after the login without a second press", async ({
    page,
  }, testInfo) => {
    const stamp = `${testInfo.project.name}-${Date.now()}`.toLowerCase();
    const [added, typed, email] = ["ana", "sam", "maya"].map(
      (name) => `${name}-${stamp}@example.org`,
    );
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
    await openInviteStep(page);
    await addressBox(page).fill(added);
    await button(page, inviteCopy.add).click();
    await expect(page.getByText(added)).toBeVisible();
    await addressBox(page).fill(typed);
    await button(page, inviteCopy.sendInvitations).click();

    const login = page.getByRole("dialog", { name: loginCopy.inviteTitle });
    await login.locator('input[type="email"]').fill(email);
    await login.getByRole("button", { name: loginCopy.sendMagicLink }).click();
    await expect(
      page.getByRole("dialog", { name: loginCopy.successTitle }),
    ).toBeVisible();

    let invited: string[] | undefined;
    page.on("request", (request) => {
      if (request.method() !== "POST") return;
      if (!request.url().endsWith("/api/rules")) return;
      invited = request.postDataJSON().stakeholderEmails;
    });
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/completed/, { timeout: 20_000 });
    expect(invited).toEqual([added, typed]);
    await readLinkFor(added);
    await readLinkFor(typed);
  });
});
