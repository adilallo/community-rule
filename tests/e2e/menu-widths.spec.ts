import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { doubleText } from "./helpers";

/** On a light page. */
async function openExport(page: Page) {
  await page.addInitScript(() =>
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
    ),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Export" }).press("Enter");
}

/** On a dark dialog. */
async function openMoreOptions(page: Page) {
  await page.goto("/create/core-values", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Write a value" }).click();
  await page.keyboard.type("Tool care");
  await page.keyboard.press("Enter");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Value options" })
    .press("Enter");
}

/** Whether the 2px white line runs along the whole of each side, corners too. */
async function ringAround(page: Page, row: Locator) {
  const box = (await row.boundingBox())!;
  const { data, info } = await sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const scale = info.width / page.viewportSize()!.width;
  const left = Math.round(box.x * scale);
  const top = Math.round(box.y * scale);
  const right = Math.round((box.x + box.width) * scale) - 1;
  const bottom = Math.round((box.y + box.height) * scale) - 1;
  const isWhite = (x: number, y: number) => {
    const at = (y * info.width + x) * info.channels;
    return data.subarray(at, at + 3).every((channel) => channel >= 250);
  };
  /** From a corner along the side, looking `inX`, `inY` into the row. */
  const isWhole = (x: number, y: number, inX: number, inY: number) => {
    const length = inX ? bottom - top : right - left;
    for (let along = 1; along < length; along += 1) {
      let thick = 0;
      // A row can start between two pixels, so the count begins just outside it.
      for (let deep = -1; deep < 4 * scale; deep += 1) {
        const across = inX ? 0 : along;
        const down = inX ? along : 0;
        if (isWhite(x + across + deep * inX, y + down + deep * inY)) thick += 1;
      }
      if (thick < 2 * scale) return false;
    }
    return true;
  };
  return {
    top: isWhole(left, top, 0, 1),
    right: isWhole(right, top, -1, 0),
    bottom: isWhole(left, bottom, 0, -1),
    left: isWhole(left, top, 1, 0),
  };
}

/** Every label is inside the menu, with nothing of it cut off. */
async function expectWholeLabels(page: Page, labels: string[]) {
  const menu = page.getByRole("menu");
  const outer = (await menu.boundingBox())!;
  for (const label of labels) {
    const text = menu.getByText(label, { exact: true });
    expect(
      await text.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.scrollHeight <= el.clientHeight,
      ),
      label,
    ).toBe(true);
    const box = (await text.boundingBox())!;
    expect(box.x + box.width, label).toBeLessThanOrEqual(
      outer.x + outer.width - 12,
    );
  }
}

const MENUS = [
  {
    name: "Export",
    open: openExport,
    width: 208,
    labels: ["Download PDF", "Download zine", "Download Markdown", "Print"],
  },
  {
    name: "Value options",
    open: openMoreOptions,
    width: 166,
    labels: ["Customize", "Make a copy"],
  },
];

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  for (const { name, open, width, labels } of MENUS) {
    test(`${name} has its drawn width, whole labels and a whole focus ring at ${view.width}`, async ({
      page,
      browserName,
      isMobile,
    }) => {
      await page.setViewportSize(view);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page);
      const menu = page.getByRole("menu");
      const rows = menu.getByRole("menuitem");
      await expect(menu).toHaveCSS("width", `${width}px`);
      await expect(rows).toHaveText(labels);
      if (name === "Export") {
        const outer = (await menu.boundingBox())!;
        const button = (await page
          .getByRole("button", { name })
          .boundingBox())!;
        expect(outer.x + width).toBeCloseTo(button.x + button.width, 1);
        expect(outer.y).toBeCloseTo(button.y + button.height + 8, 1);
      }

      await expectWholeLabels(page, labels);

      // A phone has no Tab or arrow keys.
      if (!isMobile) {
        // Safari's Tab passes over buttons unless Option is held.
        const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
        // Export opens on its first row and takes the arrow keys and End.
        const [toFirst, toLast] =
          name === "Export" ? ["Home", "End"] : [tab, tab];
        for (const [key, row] of [
          [toFirst, rows.first()],
          [toLast, rows.last()],
        ] as const) {
          await page.keyboard.press(key);
          await expect(row).toBeFocused();
          expect(await ringAround(page, row)).toEqual({
            top: true,
            right: true,
            bottom: true,
            left: true,
          });
        }
      }
    });
  }
}

for (const width of [320, 390]) {
  for (const { name, open, labels } of MENUS) {
    test(`${name} stays inside a screen ${width} wide, also with text at twice its size`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page);
      const margin = 20;

      for (const text of ["normal", "twice"]) {
        if (text === "twice") await doubleText(page.locator("body"));
        await expectWholeLabels(page, labels);
        const outer = (await page.getByRole("menu").boundingBox())!;
        const right = outer.x + outer.width;
        expect(outer.x, text).toBeGreaterThanOrEqual(margin);
        expect(right, text).toBeLessThanOrEqual(width - margin);
      }
    });
  }
}
