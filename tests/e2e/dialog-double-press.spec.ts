import { expect, test } from "@playwright/test";
import { stubDestructiveApis } from "./helpers";

// A dialog that is still moving in has no fixed place to measure.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("a dialog closes on one click beside it, not on a double click or a press that starts inside", async ({
  page,
}) => {
  await stubDestructiveApis(page);
  await page.addInitScript(() => {
    localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Fern Street Garden" }),
    );
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/create/final-review", { waitUntil: "networkidle" });

  const opener = page.getByRole("button", { name: "Edit Fern Street Garden" });
  const { x, y, width, height } = (await opener.boundingBox())!;
  const at = { x: x + width - 4, y: y + height / 2 };
  await page.mouse.dblclick(at.x, at.y);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(at.x).toBeGreaterThan(box.x + box.width);

  const inside = { x: box.x + box.width / 2, y: box.y + box.height - 90 };
  for (const [from, to] of [
    [inside, at],
    [at, inside],
  ]) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y);
    await page.mouse.up();
    await expect(dialog).toBeVisible();
  }

  await page.mouse.click(at.x, at.y);
  await expect(dialog).toBeHidden();
});
