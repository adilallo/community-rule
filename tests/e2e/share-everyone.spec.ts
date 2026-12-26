import { expect, test, type Page } from "@playwright/test";

/** Everything Share does to a list of 18 and to a link, answered here. */
async function openShare(page: Page) {
  const calls: string[] = [];
  let link = true;
  let readers = Array.from({ length: 18 }, (_, i) => ({
    id: `s${i + 1}`,
    email: `neighbor${i + 1}@example.org`,
    initials: "N",
    role: "reader",
  }));
  const share = () => ({
    share: {
      visibility: link ? "shared_by_link" : "private",
      shareSlug: link ? "k7f2-9qxm" : null,
      shareUrl: link
        ? "http://127.0.0.1/r/k7f2-9qxm"
        : "http://127.0.0.1/rules/r0",
      shareUrlDisplay: link ? "127.0.0.1/r/k7f2-9qxm" : null,
      title: "Fern Street Garden",
      ownerEmail: "ana@example.org",
      ownerInitials: "A",
      readers,
      copyEnabled: true,
    },
  });
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "ana@example.org" } } }),
  );
  await page.route("**/api/rules/r0/share", (route) => {
    if (route.request().method() !== "GET") {
      calls.push(`share ${route.request().postData()}`);
      link = false;
    }
    return route.fulfill({ json: share() });
  });
  await page.route("**/api/rules/r0/stakeholders/*", (route) => {
    const id = route.request().url().split("/").at(-1);
    calls.push(`remove ${id}`);
    readers = readers.filter((reader) => reader.id !== id);
    return route.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "createFlow.lastPublished",
      JSON.stringify({
        id: "r0",
        title: "Fern Street Garden",
        summary: "We grow food together.",
        document: { sections: [] },
        finishedAt: "2026-12-01T10:00:00.000Z",
        ownerEmail: "ana@example.org",
      }),
    ),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  const button = page.getByRole("button", { name: "Share", exact: true });
  const more = page.getByRole("button", { name: "More options" });
  await expect(button.or(more).first()).toBeVisible();
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole("menuitem", { name: "Share" }).click();
  } else await button.click();
  return calls;
}

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`${view.width} by ${view.height}`, () => {
    test.use({ viewport: view });

    test("the count line lists all 18, and the last one can be removed", async ({
      page,
    }) => {
      const calls = await openShare(page);
      const dialog = page.getByRole("dialog");
      await dialog
        .getByRole("button", { name: /more people can read it$/ })
        .press("Enter");
      await expect(dialog.getByText("People with access")).toBeFocused();
      await expect(
        dialog.getByRole("heading", { name: "Share this Rule" }),
      ).toBeVisible();
      const people = dialog.getByRole("listitem");
      await expect(people).toHaveCount(19);

      const last = people.last();
      await expect(last).toContainText("neighbor18@example.org");
      await last.getByRole("button", { name: "Remove" }).press("Enter");
      await expect(
        dialog.getByRole("heading", {
          name: "Remove neighbor18@example.org?",
        }),
      ).toBeFocused();
      await dialog.getByRole("button", { name: "Cancel" }).press("Enter");
      await expect(last.getByRole("button", { name: "Remove" })).toBeFocused();
      await expect(last).toBeInViewport({ ratio: 1 });

      await last.getByRole("button", { name: "Remove" }).press("Enter");
      await dialog.getByRole("button", { name: "Remove" }).press("Enter");
      await expect(people).toHaveCount(18);
      await expect(dialog.getByText("neighbor18@example.org")).toHaveCount(0);
      expect(calls).toEqual(["remove s18"]);

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    });

    test("turning the link off asks first", async ({ page }) => {
      // A dialog that is still moving in has no fixed place to measure.
      await page.emulateMedia({ reducedMotion: "reduce" });
      const calls = await openShare(page);
      const dialog = page.getByRole("dialog");
      const address = dialog.getByRole("textbox", {
        name: "Anyone with the link",
      });
      const turnOff = dialog.getByRole("button", { name: "Turn off link" });

      await turnOff.press("Enter");
      await expect(
        dialog.getByRole("heading", { name: "Turn off the link?" }),
      ).toBeFocused();
      if (view.width === 390) {
        expect(await dialog.boundingBox()).toEqual({
          x: 0,
          y: 598,
          width: 390,
          height: 246,
        });
      }
      await dialog
        .getByRole("button", { name: "Keep the link on" })
        .press("Enter");
      await expect(turnOff).toBeFocused();
      if (view.width === 390) {
        expect((await dialog.boundingBox())!.height).toBe(844);
      }
      await expect(address).toHaveValue("127.0.0.1/r/k7f2-9qxm");
      expect(calls).toEqual([]);

      await turnOff.press("Enter");
      await turnOff.press("Enter");
      await expect(
        dialog.getByText("Only the people you invite can read it."),
      ).toBeVisible();
      await expect(address).toHaveCount(0);
      await expect(dialog.getByText("neighbor1@example.org")).toBeVisible();
      expect(calls).toHaveLength(1);
    });
  });
}
