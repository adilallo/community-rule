import { expect, test, type Locator, type Page } from "@playwright/test";

// A dialog that is still moving in has no fixed place to measure.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const DRAFT_KEY = "create-flow-anonymous";
const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
};

async function openShare(page: Page) {
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "yes");
      localStorage.setItem(key, value);
    },
    [DRAFT_KEY, JSON.stringify(draft)],
  );
  await page.goto("/create/confirm-stakeholders", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("button", { name: "Finish without inviting" }).click();
  await page.waitForURL(/\/create\/completed/);
  const share = page.getByRole("button", { name: "Share", exact: true });
  const more = page.getByRole("button", { name: "More options" });
  await expect(share.or(more).first()).toBeVisible();
  if (await more.isVisible()) {
    await more.click();
    await page.getByText("Share", { exact: true }).last().click();
  } else {
    await share.click();
  }
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Fern Street Garden")).toBeVisible();
  return dialog;
}

test.beforeEach(async ({ page }) => {
  // The limits are per network, and the tests share one.
  const part = () => Math.floor(Math.random() * 256);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
});

/** Where the last line of the words stands. */
const baseline = (words: Locator) =>
  words.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = walker.nextNode() as Text;
    for (let node; (node = walker.nextNode()); ) last = node as Text;
    const range = document.createRange();
    range.setStart(last, last.length - 1);
    range.setEnd(last, last.length);
    return range.getBoundingClientRect().bottom;
  });

for (const view of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`Share keeps one height logged out, ${view.width} by ${view.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(view);
    const dialog = await openShare(page);
    const height = async () => (await dialog.boundingBox())!.height;
    const turnOn = dialog.getByRole("button", { name: "Turn on link" });
    const copy = dialog.getByRole("button", { name: "Copy link" });
    // Drawn at 584 with the link on and 490 without; every state gets the taller one.
    const drawn = view.width < 640 ? view.height : 584;
    expect(await height()).toBe(drawn);

    const place = (await turnOn.boundingBox())!;
    await turnOn.click();
    const first = dialog.getByText("Check the box above first.");
    await expect(first).toBeVisible();
    expect(await baseline(first), "words beside the button").toBeCloseTo(
      await baseline(turnOn),
      0,
    );
    expect(await height(), "box not ticked").toBe(drawn);
    expect(await turnOn.boundingBox(), "box not ticked").toEqual(place);

    await dialog
      .getByRole("checkbox", {
        name: "Our community agreed to share this Rule",
      })
      .check();
    expect(await height(), "box ticked").toBe(drawn);

    await page.route("**/api/rules/*/share", (route) => route.abort());
    await turnOn.click();
    await expect(dialog.getByText("The link did not turn on.")).toBeVisible();
    expect(await height(), "link did not turn on").toBe(drawn);
    expect(await turnOn.boundingBox(), "link did not turn on").toEqual(place);

    await page.unroute("**/api/rules/*/share");
    await turnOn.click();
    await expect(copy).toBeVisible();
    expect(await height(), "link on").toBe(drawn);

    const copyWidth = (await copy.boundingBox())!.width;
    await copy.click();
    const copied = dialog.getByRole("button", { name: "Copied" });
    await expect(copied).toBeVisible();
    expect(await height(), "link copied").toBe(drawn);
    expect((await copied.boundingBox())!.width).toBe(copyWidth);
    await expect(copy).toBeVisible();

    await page.route("**/api/rules/*/share", (route) => route.abort());
    const copyPlace = await copy.boundingBox();
    await dialog.getByRole("button", { name: "Turn off link" }).click();
    await expect(
      dialog.getByText("The link did not turn off. Try again."),
    ).toBeVisible();
    expect(await height(), "link did not turn off").toBe(drawn);
    expect(await copy.boundingBox(), "link did not turn off").toEqual(
      copyPlace,
    );
  });
}
