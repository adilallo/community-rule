import { expect, test, type Page } from "@playwright/test";
import topNav from "../../messages/en/create/topNav.json";
import loginCopy from "../../messages/en/pages/login.json";
import { putDraft } from "./helpers";

const OLD_NAME = "Oak Street Garden";
const NEW_NAME = "Oak Street Garden North";

const notice = (page: Page) =>
  page.getByRole("alert").filter({ hasText: topNav.noRoomTitle });
const nameField = (page: Page) => page.getByRole("textbox").first();

/** Takes the last free character, so nothing longer than what is there fits. */
const fillStorage = (page: Page) =>
  page.evaluate(() => {
    let filler = "";
    for (let size = 2 ** 23; size >= 1; size = Math.floor(size / 2)) {
      try {
        localStorage.setItem("e2e-filler", filler + "x".repeat(size));
        filler += "x".repeat(size);
      } catch {
        // Too much. The next piece is half as long.
      }
    }
  });

/** Naming the storage throws, as with all site data blocked. */
const blockStorage = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException("denied", "SecurityError");
        },
      });
    }
  });

async function openFullBrowser(page: Page) {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await putDraft(page, { title: OLD_NAME });
  await page.goto("/create/community-name", { waitUntil: "networkidle" });
  await expect(nameField(page)).toHaveValue(OLD_NAME);
  await fillStorage(page);
}

async function openBlockedBrowser(page: Page) {
  await blockStorage(page);
  await page.goto("/create/community-name", { waitUntil: "networkidle" });
}

for (const [what, open] of [
  ["full", openFullBrowser],
  ["blocked", openBlockedBrowser],
] as const) {
  for (const width of [390, 1280]) {
    test(`the step says that answers are not stored at ${width}, storage ${what}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await open(page);
      await expect(notice(page)).toHaveCount(0);
      await nameField(page).fill(NEW_NAME);
      await expect(notice(page)).toHaveCount(1);
      await expect(notice(page)).toContainText(topNav.noRoomLogInDescription);
      await nameField(page).press("End");
      await nameField(page).pressSequentially("east");
      await expect(notice(page)).toHaveCount(1);

      const box = (await notice(page).boundingBox())!;
      const field = (await nameField(page).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(field.y + field.height).toBeLessThanOrEqual(box.y);

      await page
        .getByRole("button", { name: topNav.saveAndExit, exact: true })
        .click();
      const dialog = page.getByRole("dialog", {
        name: loginCopy.saveProgressTitle,
      });
      await expect(dialog).toContainText(loginCopy.saveProgressNoRoomSubtitle);
      await expect(dialog).not.toContainText(loginCopy.saveProgressSubtitle);
    });
  }
}

test("the notice goes once the browser has room again, and the answer is stored", async ({
  page,
}) => {
  await openFullBrowser(page);
  await nameField(page).fill(NEW_NAME);
  await expect(notice(page)).toHaveCount(1);
  await page.evaluate(() => localStorage.removeItem("e2e-filler"));
  await nameField(page).fill(`${NEW_NAME}east`);
  await expect(notice(page)).toHaveCount(0);
  await page.reload({ waitUntil: "networkidle" });
  await expect(nameField(page)).toHaveValue(`${NEW_NAME}east`);
});

test("a login link asked for from the notice carries the answers on the page", async ({
  page,
}) => {
  const asked: { draft?: { title?: string } }[] = [];
  await page.route("**/api/auth/magic-link/request", async (route) => {
    asked.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await openFullBrowser(page);
  await nameField(page).fill(NEW_NAME);
  await notice(page).getByRole("button", { name: topNav.noRoomLogIn }).click();
  const dialog = page.getByRole("dialog", {
    name: loginCopy.saveProgressTitle,
  });
  await dialog.getByRole("textbox").fill("ana@example.org");
  await dialog.getByRole("button", { name: loginCopy.sendMagicLink }).click();
  await expect.poll(() => asked).toHaveLength(1);
  expect(asked[0].draft?.title).toBe(NEW_NAME);
});
