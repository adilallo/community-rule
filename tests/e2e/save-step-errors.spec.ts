import { expect, test, type Page } from "@playwright/test";
import copy from "../../messages/en/create/community/communitySave.json";
import { doubleText } from "./helpers";

/** The error stands on its own line over the hint, and nothing above it moves. */
const FAILURES = [
  {
    what: "a wrong address",
    address: "maya@example",
    error: copy.errorMessage,
  },
  { what: "a failed send", address: "maya@example.org", error: copy.sendError },
];
const WINDOWS = [
  { width: 320, height: 640, underTitle: null },
  // How far under the top of the title the design has the field.
  { width: 390, height: 844, underTitle: 128 },
  { width: 1280, height: 800, underTitle: 117 },
];

const field = (page: Page) =>
  page.getByRole("textbox", { name: copy.inputLabel });
const place = (page: Page, words: string) =>
  page.getByText(words, { exact: true }).evaluate((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return { top, bottom, left, right };
  });
const fitsAcross = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <=
      document.documentElement.clientWidth,
  );

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/auth/magic-link/request", (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.addInitScript(() =>
    localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Fern Street Garden" }),
    ),
  );
  await page.goto("/create/community-save", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

async function send(page: Page, address: string) {
  await field(page).fill(address);
  await page.getByRole("button", { name: "Send the link" }).click();
}

for (const { width, height, underTitle } of WINDOWS) {
  for (const { what, address, error } of FAILURES) {
    test(`${what} keeps the line and the hint at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page);
      const title = page.getByRole("heading", { name: copy.title });
      const above = async () => [
        await title.boundingBox(),
        await place(page, copy.description),
        await field(page).boundingBox(),
      ];
      const before = await above();
      const hintBefore = await place(page, copy.skipHint);
      if (underTitle !== null) {
        const { y } = (await field(page).boundingBox())!;
        const space = y - (await title.boundingBox())!.y;
        expect(Math.abs(space - underTitle)).toBeLessThanOrEqual(1);
      }

      await send(page, address);
      const red = page.getByText(error, { exact: true });
      await expect(red).toBeVisible();
      await expect(red).toHaveCSS("color", "rgb(255, 106, 98)");
      await expect(field(page)).toHaveAccessibleDescription(
        `${error} ${copy.skipHint}`,
      );
      expect(await above()).toEqual(before);

      const errorNow = await place(page, error);
      const hintNow = await place(page, copy.skipHint);
      // The error takes the hint's place, and the hint goes on right under it.
      expect(errorNow.top).toBeCloseTo(hintBefore.top, 0);
      expect(hintNow.top).toBeCloseTo(errorNow.bottom, 0);
      expect(hintNow.left).toBe(errorNow.left);
      expect(hintNow.right).toBeLessThanOrEqual(width);
      await expect(page.getByText(copy.skipHint, { exact: true })).toHaveCSS(
        "color",
        await page
          .getByText(copy.description, { exact: true })
          .evaluate((element) => getComputedStyle(element).color),
      );
      expect(await fitsAcross(page)).toBe(true);
    });
  }
}

for (const { width, height } of WINDOWS) {
  test(`with text at 200% the error and the hint can be read at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    const { address, error } = FAILURES[1];
    await send(page, address);
    await expect(page.getByText(error, { exact: true })).toBeVisible();
    await doubleText(page.locator("main"));

    expect(await fitsAcross(page)).toBe(true);
    for (const words of [copy.description, error, copy.skipHint]) {
      const { left, right } = await place(page, words);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
    }
    const hint = page.getByText(copy.skipHint, { exact: true });
    await hint.evaluate((element) => element.scrollIntoView({ block: "end" }));
    const footer = await page.getByRole("contentinfo").boundingBox();
    const { bottom } = await place(page, copy.skipHint);
    expect(bottom).toBeLessThanOrEqual((footer?.y ?? height) + 1);
  });
}
