import { expect, test, type Page } from "@playwright/test";

const toasts = (page: Page) =>
  page
    .getByRole("alert")
    .filter({ has: page.getByRole("button", { name: "Close" }) });

/** The footer's black ground starts 8 above its progress bar, and the toast rests on it. */
const FOOTER_TOP = 8;

async function expectOnlyToast(page: Page, words: string) {
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toContainText(words);
  // It rises 8 when it comes.
  await toasts(page).evaluate((el) =>
    Promise.all(el.getAnimations().map((rise) => rise.finished)),
  );
  const toast = (await toasts(page).boundingBox())!;
  const footer = (await page.locator("footer").last().boundingBox())!;
  expect(
    Math.abs(footer.y - FOOTER_TOP - (toast.y + toast.height)),
  ).toBeLessThan(1);
  expect(toast.x).toBe(0);
  expect(toast.width).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
}

const connection = (page: Page, event: "offline" | "online") =>
  page.evaluate((name) => window.dispatchEvent(new Event(name)), event);

for (const [width, height] of [
  [390, 844],
  [1280, 800],
]) {
  test(`shows only the newest message at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    let answer: { status?: number; json: unknown } = { json: { ok: true } };
    await page.clock.install();
    await page.route("**/api/auth/magic-link/request", (route) =>
      route.fulfill(answer),
    );
    await page.addInitScript(() =>
      localStorage.setItem(
        "create-flow-anonymous",
        JSON.stringify({ title: "Fern Street Garden" }),
      ),
    );
    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    await page.getByRole("textbox").first().fill("ana@example.org");
    await page.getByRole("textbox").first().press("Enter");
    await expectOnlyToast(page, "Check your email");

    await connection(page, "offline");
    await expectOnlyToast(page, "You are offline");
    await connection(page, "online");
    await expectOnlyToast(page, "Back online");
    await toasts(page).getByRole("button", { name: "Close" }).click();
    await expectOnlyToast(page, "Check your email");
    await page.clock.runFor(30_500);
    await expect(
      toasts(page).getByRole("button", { name: "send it again" }),
    ).toBeVisible();
    await toasts(page).getByRole("button", { name: "Close" }).click();
    await expect(toasts(page)).toHaveCount(0);

    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    await page.getByRole("textbox").first().fill("ana@example.org");
    await page.getByRole("textbox").first().press("Enter");
    await expectOnlyToast(page, "Check your email");
    await page.clock.runFor(30_500);
    answer = { status: 502, json: { error: { code: "mail_failed" } } };
    await toasts(page).getByRole("button", { name: "send it again" }).click();
    await expectOnlyToast(page, "The email did not send");
    await connection(page, "online");
    await expectOnlyToast(page, "The email did not send");
    await toasts(page).getByRole("button", { name: "Close" }).click();
    await expectOnlyToast(page, "Back online");
  });
}

for (const width of [390, 1280]) {
  test(`says what to do about a bad address at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/create/community-save", { waitUntil: "networkidle" });
    const field = page.getByRole("textbox").first();
    await field.fill("ana at example");
    await field.press("Enter");
    await expect(field).toHaveAccessibleDescription(
      /Check your email address\. We need it to send your link\./,
    );
  });
}
