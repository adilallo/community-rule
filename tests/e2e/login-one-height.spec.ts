import { expect, test } from "@playwright/test";

// A dialog that is still moving in has no fixed place to measure.
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const view of [
  { width: 1280, height: 900 },
  { width: 640, height: 900 },
]) {
  test(`Log in keeps one height and one button width while a link is sent at ${view.width}`, async ({
    page,
  }) => {
    let answer = () => {};
    const answered = new Promise<void>((resolve) => (answer = resolve));
    await page.route("**/api/auth/magic-link/request", async (route) => {
      await answered;
      await route.fulfill({ json: { ok: true } });
    });
    await page.setViewportSize(view);
    await page.goto("/login", { waitUntil: "networkidle" });
    const dialog = page.getByRole("dialog");
    await page
      .getByRole("textbox", { name: "Email address" })
      .fill("a.rather.long.address@neighbourhood-garden.example.org");

    const frame = await dialog.boundingBox();
    const send = dialog.getByRole("button", { name: "Send login link" });
    const place = await send.boundingBox();
    await send.click();
    const sending = dialog.getByRole("button", { name: "Sending" });
    await expect(sending).toBeVisible();
    expect(await sending.boundingBox()).toEqual(place);

    answer();
    await expect(
      dialog.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible();
    expect(await dialog.boundingBox()).toEqual(frame);
  });
}
