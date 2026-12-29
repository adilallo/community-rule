import { expect, test, type Page } from "@playwright/test";

/** A finished Rule whose agreement is saved here, as the server would. */
async function openFinishedRule(page: Page) {
  await page.route("**/api/rules/r0/agreement", (route) => {
    const { date, how } = route.request().postDataJSON();
    return route.fulfill({
      json: {
        agreement: {
          recorded: Boolean(date || how),
          date: date || null,
          how: how || null,
        },
      },
    });
  });
  await page.addInitScript(() => {
    if (sessionStorage.getItem("createFlow.lastPublished")) return;
    sessionStorage.setItem(
      "createFlow.lastPublished",
      JSON.stringify({
        id: "r0",
        title: "Fern Street Garden",
        summary: "We grow food together.",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [{ title: "Care", body: "We look after each other." }],
            },
          ],
        },
      }),
    );
  });
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  await expect(page.getByText("Not yet agreed")).toBeVisible();
}

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`Notices on a finished Rule at ${view.width}`, () => {
    test.use({ viewport: view });

    for (const [item, file, words] of [
      [
        "PDF",
        "Fern Street Garden Rule.pdf",
        "Your PDF is downloadedPrint a copy for anyone who reads on paper.",
      ],
      [
        "zine",
        "Fern Street Garden zine.pdf",
        "Your zine is downloadedPrint on both sides and flip on the short edge. Fold it in half and staple the fold.",
      ],
      [
        "Markdown",
        "RULE.md",
        "Markdown is downloadedPut it in a wiki or a shared folder so your community can find it.",
      ],
    ]) {
      test(`says that the ${item} is downloaded`, async ({ page }) => {
        await openFinishedRule(page);
        await page.getByRole("button", { name: "Export" }).press("Enter");
        await expect(page.getByRole("menu")).toHaveCSS("width", "208px");
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          page.getByRole("menuitem", { name: item }).press("Enter"),
        ]);
        expect(download.suggestedFilename()).toBe(file);
        const notice = page.getByRole("alert").filter({ hasText: words });
        await expect(notice).toBeInViewport({ ratio: 1 });
        const box = (await notice.boundingBox())!;
        expect(box.x).toBe(0);
        expect(box.width).toBe(view.width);
      });
    }

    test("a date is saved, changed and taken away by keyboard", async ({
      page,
    }) => {
      await openFinishedRule(page);
      const dialog = page.getByRole("dialog");
      const date = dialog.getByLabel("Date your community agreed");
      const how = dialog.getByLabel("How your community agreed");
      const save = dialog.getByRole("button", { name: "Save" });

      await page
        .getByRole("button", { name: "Add the date you agreed" })
        .press("Enter");
      await save.press("Enter");
      await expect(dialog.getByRole("alert")).toHaveText(
        "Add the date or how your community agreed.",
      );
      await expect(page.getByText("Not yet agreed")).toBeAttached();

      await date.fill("25 April 2027");
      await how.fill("Show of hands.");
      await save.press("Enter");
      await expect(dialog).toBeHidden();
      await expect(
        page.getByRole("alert").filter({
          hasText:
            "Date savedEveryone who can read your Rule sees it. Downloads show it too.",
        }),
      ).toBeInViewport({ ratio: 1 });
      await expect(page.getByText("Agreed 25 April 2027")).toBeVisible();

      await page
        .getByRole("button", { name: "Change the date you agreed" })
        .press("Enter");
      await expect(date).toHaveValue("25 April 2027");
      await date.fill("");
      await how.fill("");
      await save.press("Enter");
      await expect(dialog).toBeHidden();
      await expect(page.getByText("Not yet agreed")).toBeVisible();
      await expect(page.getByText("Date saved")).toBeHidden();
    });
  });
}
