import { expect, test } from "@playwright/test";

test.describe("A login link request that gets no answer", () => {
  for (const [surface, path] of [
    ["the login page", "/login"],
    ["the Log in dialog", "/about"],
  ] as const) {
    test(`ends with the connection error on ${surface}`, async ({ page }) => {
      await page.clock.install();
      await page.route("**/api/auth/magic-link/request", () => {});
      await page.goto(path);
      const email = page.getByRole("textbox", { name: "Email address" });
      if (path !== "/login") {
        const open = page
          .getByRole("banner")
          .getByRole("link", { name: /log in/i });
        await expect(async () => {
          await open.click({ timeout: 1000 });
          await expect(email).toBeVisible({ timeout: 1000 });
        }).toPass();
      }

      await email.fill("ana@example.org");
      const asked = page.waitForRequest("**/api/auth/magic-link/request");
      await page.getByRole("button", { name: "Send login link" }).click();
      await asked;
      await expect(email).not.toBeEditable();

      await page.clock.fastForward(20_000);
      await expect(
        page.getByText(
          "Something went wrong. Check your connection and try again.",
        ),
      ).toBeVisible();
      await expect(email).toBeEditable();
      await expect(email).toHaveValue("ana@example.org");
      await expect(
        page.getByRole("button", { name: "Send login link" }),
      ).toBeEnabled();
    });
  }
});

test("Log in sends an address typed before the page's scripts arrive", async ({
  page,
}) => {
  let release = () => {};
  const typed = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await typed;
    await route.continue();
  });
  await page.route("**/api/auth/magic-link/request", (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  await page.goto("/login", { waitUntil: "commit" });
  const email = page.getByRole("textbox", { name: "Email address" });
  await email.fill("ana@example.org");
  const loaded = page.waitForLoadState("networkidle");
  release();
  await loaded;
  await expect(email).toHaveValue("ana@example.org");

  const asked = page.waitForRequest("**/api/auth/magic-link/request");
  await page.getByRole("button", { name: "Send login link" }).click();
  expect((await asked).postDataJSON().email).toBe("ana@example.org");
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
});
