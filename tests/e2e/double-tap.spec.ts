import { expect, test } from "@playwright/test";

test.use({
  hasTouch: true,
  // Wide enough for a dialog with some of the page around it.
  viewport: { width: 820, height: 1180 },
  contextOptions: { reducedMotion: "reduce" },
});

test("the second tap of a double tap leaves the new dialog open", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/about", { waitUntil: "networkidle" });
  const logIn = page.getByRole("banner").getByRole("link", { name: /log in/i });
  const box = (await logIn.boundingBox())!;
  const tap = () =>
    page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  const dialog = page.getByRole("dialog");

  // The clock stands still, so a slow browser cannot make the taps too far apart.
  await page.clock.pauseAt(Date.now() + 60_000);
  await tap();
  await expect(dialog).toBeVisible();
  const opened = await dialog.elementHandle();
  await tap();
  await page.clock.runFor(350);
  // A tap that closes the dialog also reaches the link, which opens another.
  expect(await opened!.isVisible()).toBe(true);

  // Away from the link, or this would count as the third tap of one series.
  await page.touchscreen.tap(10, 600);
  await expect(dialog).toBeHidden();
});
