import { expect, test } from "@playwright/test";

/** Answers every request here, so no mail goes out. */
test("Resend says a new link was sent, in one message", async ({ page }) => {
  let sent = 0;
  await page.route("**/api/auth/magic-link/request", async (route) => {
    sent += 1;
    await route.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Fern Street Garden" }),
    ),
  );
  await page.goto("/create/community-save", { waitUntil: "networkidle" });
  await page.getByRole("textbox").first().fill("ana@example.org");
  await page.getByRole("textbox").first().press("Enter");
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.getByRole("button", { name: "Resend" }).click();
  await expect(page.getByText("New link sent")).toBeVisible();
  await expect(page.getByText("Check your email")).toHaveCount(0);
  expect(sent).toBe(2);

  // Two live regions around one message read it out twice.
  const live = await page.getByText("New link sent").evaluate((el) => {
    let count = 0;
    for (let at: Element | null = el; at; at = at.parentElement)
      if (at.matches("[aria-live], [role=status], [role=alert]")) count += 1;
    return count;
  });
  expect.soft(live).toBe(1);

  const toast = page.getByRole("alert").filter({ hasText: "New link sent" });
  await expect(toast.getByRole("button")).toHaveText(["Resend"]);
  await expect(toast).toHaveCSS("background-color", "rgb(48, 48, 48)");
  await page.goBack();
  await expect(toast).toHaveCount(0);
});
