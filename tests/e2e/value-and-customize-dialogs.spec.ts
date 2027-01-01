import { expect, test, type Locator, type Page } from "@playwright/test";
import { goBackInDialog } from "./helpers";

/** The value card's rows and steps, and Enter and focus in Customize. */
const long =
  "We share the harvest with every house on the street and leave the last beds for whoever comes late. ".repeat(
    4,
  );
const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: { ecology: { meaning: long, signals: "" } },
};

async function openValue(page: Page, label = "Ecology", id = "ecology") {
  await page.addInitScript(
    (value) => localStorage.setItem("create-flow-anonymous", value),
    JSON.stringify({
      ...draft,
      selectedCoreValueIds: [id],
      coreValuesChipsSnapshot: [{ id, label, state: "selected" }],
    }),
  );
  await page.goto("/create/core-values", { waitUntil: "networkidle" });
  await page
    .getByRole("main")
    .getByRole("button", { name: new RegExp(`^${label}`) })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
}
const rows = (page: Page) =>
  page.getByRole("dialog").locator("button[aria-describedby][data-figma-node]");

for (const width of [1280, 390, 320]) {
  test(`value rows fit at ${width}`, async ({
    page,
    browserName,
    isMobile,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openValue(page);
    await expect(rows(page)).toHaveCount(2);
    const dialog = (await page.getByRole("dialog").boundingBox())!;
    for (const row of await rows(page).all()) {
      const box = (await row.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(dialog.x);
      expect(box.x + box.width).toBeLessThanOrEqual(dialog.x + dialog.width);
      const mark = (await row.locator("svg").first().boundingBox())!;
      const words = (await row.locator("[id]").first().boundingBox())!;
      expect(Math.round(mark.x - box.x)).toBe(12);
      expect(Math.round(words.x - box.x)).toBe(40);
      expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
    }
    const [first, second] = await rows(page).all();
    // However long the meaning, its row shows all of it.
    const meaning = first.getByText(long.trim(), { exact: true });
    await expect(meaning).toBeVisible();
    expect(
      await meaning.evaluate((el) => el.scrollHeight <= el.clientHeight),
    ).toBe(true);
    if (width === 1280)
      expect(Math.round((await first.boundingBox())!.height)).toBe(188);
    // A phone has no pointer to hover with and no Tab key.
    if (isMobile) return;
    const edge = (row: Locator) =>
      row.evaluate((el) => getComputedStyle(el, "::before").borderTopColor);
    await first.hover();
    await expect.poll(() => edge(first)).toBe("rgb(253, 250, 168)");
    expect(await edge(second)).toBe("rgba(0, 0, 0, 0)");
    // Safari's Tab passes over buttons unless Option is held.
    await second.press(
      browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab",
    );
    await expect(first).toBeFocused();
  });
}

for (const width of [1280, 390, 320]) {
  test(`a value section has a help tip after its description at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openValue(
      page,
      "Looking after the garden and everyone who works in it",
    );
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: /^About / })).toHaveCount(
      0,
    );
    await rows(page).nth(1).click();
    const field = dialog.getByRole("textbox");
    await expect(field).toBeFocused();

    const icon = dialog.getByRole("button", {
      name: "About Signals of violation",
    });
    const place = async () => ({
      icon: (await icon.boundingBox())!,
      field: (await field.boundingBox())!,
    });
    // A dialog that is still moving in has no fixed place to measure.
    await dialog.evaluate((el) =>
      Promise.all(el.getAnimations().map((motion) => motion.finished)),
    );
    const before = await place();
    const lastLine = await dialog
      .getByText(/How do we know when we are not living up to/)
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el.firstChild!);
        const { right, top, bottom } = [...range.getClientRects()].at(-1)!;
        return { right, top, bottom };
      });
    expect(Math.round(before.icon.x - lastLine.right)).toBe(6);
    expect(before.icon.y).toBeGreaterThanOrEqual(lastLine.top - 1);
    expect(before.icon.y + 16).toBeLessThanOrEqual(lastLine.bottom + 1);
    expect(before.field.y - before.icon.y - 16).toBeGreaterThan(4);

    await icon.click();
    const tip = dialog.getByRole("tooltip");
    await expect(tip).toHaveText(
      "These are signs that members are not living up to the value. Write things anyone could see and name.",
    );
    const box = (await tip.boundingBox())!;
    const edges = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(edges.x + 11.5);
    expect(box.x + box.width).toBeLessThanOrEqual(edges.x + edges.width - 11.5);
    expect(await place()).toEqual(before);

    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(field).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(rows(page)).toHaveCount(2);
  });
}

test("Generate draft in a value section says the words are a first draft", async ({
  page,
}) => {
  // Only values from our list come with a draft.
  await openValue(page, "Accessibility", "accessibility");
  await rows(page).nth(1).click();
  const dialog = page.getByRole("dialog");
  const field = dialog.getByRole("textbox");
  await dialog.getByRole("button", { name: "Generate draft" }).click();
  await expect(field).toBeFocused();
  await expect(field).not.toHaveValue("");
  await expect(field).toHaveAccessibleDescription(
    "A first draft. Change anything that does not fit.",
  );
  await page.keyboard.press("End");
  await page.keyboard.type(" Empty sheds.");
  await expect(field).toHaveAccessibleDescription(
    "These are your community’s words. Change anything that does not fit.",
  );
});

for (const before of ["", "  ", "Bare beds."]) {
  test(`keyboard Undo after Generate draft goes back to ${JSON.stringify(before)}`, async ({
    page,
    browserName,
  }) => {
    // Playwright's keys make one Undo step in WebKit, so the typed words can't come back there.
    const oneStep = browserName === "webkit";
    await openValue(page, "Accessibility", "accessibility");
    await rows(page).nth(1).click();
    const dialog = page.getByRole("dialog");
    const field = dialog.getByRole("textbox");
    const generate = dialog.getByRole("button", { name: "Generate draft" });
    const save = dialog.getByRole("button", { name: "Save", exact: true });
    await field.pressSequentially(before);
    // The button is only there while the box holds no words.
    const typed = before.trim() !== "";
    if (typed) {
      await field.press("ControlOrMeta+a");
      await field.press("Backspace");
    }
    const left = typed ? "" : before;
    await expect(field).toHaveValue(left);

    await generate.click();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(/\w/);
    const drafted = await field.inputValue();
    await expect(save).toBeVisible();

    await page.keyboard.press("ControlOrMeta+z");
    const undone = oneStep ? "" : left;
    await expect(field).toHaveValue(undone);
    await expect(generate).toBeVisible();
    await expect(save).toBeVisible({ visible: undone !== "" });

    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(field).toHaveValue(drafted);
    await expect(save).toBeVisible();

    if (typed && !oneStep) {
      for (let i = 0; i < 3; i++) {
        if ((await field.inputValue()) === before) break;
        await page.keyboard.press("ControlOrMeta+z");
      }
      await expect(field).toHaveValue(before);
      await expect(save).toBeVisible();
    }
  });
}

test("a value step returns to its row and asks about changed words", async ({
  page,
  isMobile,
}) => {
  await openValue(page);
  await rows(page).nth(1).click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await expect(field).toBeFocused();
  const discard = page.getByRole("button", { name: "Discard", exact: true });
  const keep = page.getByRole("button", { name: "Keep", exact: true });
  const row = rows(page).nth(1);
  for (const [words, leave] of [
    [
      "Bare beds.",
      () => page.getByRole("button", { name: "Back to Ecology" }).click(),
    ],
    // On a phone the dialog fills the screen, so nothing is outside it.
    ...(isMobile
      ? []
      : ([["Late frost.", () => page.mouse.click(5, 5)]] as const)),
    ["Dry soil.", () => page.goBack()],
  ] as const) {
    await field.fill(words);
    await leave();
    await keep.click();
    await expect(keep).toHaveCount(0);
    await expect(row).toBeFocused();
    await expect(row).toContainText(words);
    await row.click();
    await expect(field).toHaveValue(words);
  }
  await field.fill("Weeds.");
  await page.keyboard.press("Escape");
  await discard.click();
  await expect(rows(page)).toHaveCount(2);
  await expect(row).toBeFocused();
  await expect(row).toContainText("Dry soil.");

  await rows(page).nth(1).click();
  await field.fill("Empty sheds.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(rows(page).nth(1)).toBeFocused();
  await expect(rows(page).nth(1)).toContainText("Empty sheds.");
  expect(Math.round((await rows(page).nth(1).boundingBox())!.height)).toBe(68);
});

for (const late of [false, true]) {
  const when = late ? "late" : "at once";
  for (const width of [1280, 390]) {
    test(`Back closes only the dialog on top when the browser answers ${when} at ${width}`, async ({
      page,
    }) => {
      if (late) {
        await page.addInitScript(() => {
          const go = History.prototype.go;
          History.prototype.go = function (delta) {
            setTimeout(() => go.call(this, delta), 200);
          };
        });
      }
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      await page.goto("/create/core-values", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Write a value" }).click();
      await page.keyboard.type("Tool care");
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      const heading = dialog.getByRole("heading", { name: "Tool care" });
      const name = dialog.getByRole("textbox").first();
      const customize = async () => {
        await dialog.getByRole("button", { name: "Value options" }).click();
        await page.getByRole("menuitem", { name: "Customize" }).click();
        await expect(name).toHaveValue("Tool care");
      };

      await customize();
      await page.goBack();
      await expect(name).toHaveCount(0);
      await expect(heading).toBeVisible();

      await customize();
      await page.waitForTimeout(600);
      await expect(name).toBeVisible();
      await page.goBack();
      await expect(name).toHaveCount(0);
      await expect(heading).toBeVisible();

      // Closed and opened again before the browser has gone back.
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(
        page.getByRole("textbox", { name: "Name the value" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(600);
      await expect(heading).toBeVisible();
      await page.goBack();
      await expect(dialog).toHaveCount(0);
      await expect(page).toHaveURL(/\/create\/core-values/);
    });
  }
}

test("Back still leaves no step behind when the browser never answers", async ({
  page,
}) => {
  await page.addInitScript(() => {
    History.prototype.go = () => {};
  });
  await page.goto("/create/core-values", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Write a value" }).click();
  await page.keyboard.type("Tool care");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  const field = page.getByRole("textbox", { name: "Name the value" });
  await dialog.getByRole("button", { name: "Value options" }).click();
  await page.getByRole("menuitem", { name: "Customize" }).click();
  // Next writes the history state again after a step back; the mark must stay.
  await goBackInDialog(page);
  await expect(
    dialog.getByRole("heading", { name: "Tool care" }),
  ).toBeVisible();
  const mark = () =>
    page.evaluate(() => window.history.state?.createFlowDialog ?? null);
  await expect.poll(mark).not.toBeNull();
  await page.waitForTimeout(500);
  const first = await mark();
  const length = await page.evaluate(() => window.history.length);

  for (let i = 0; i < 2; i += 1) {
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(field).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(1200);
    expect(await mark()).toBe(first);
    expect(await page.evaluate(() => window.history.length)).toBe(length);
  }

  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect.poll(mark).toBeNull();
  await expect(page).toHaveURL(/\/create\/core-values/);
});

for (const width of [1280, 390]) {
  test(`Back in Customize asks each time, and Keep goes back to the value with the words at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto("/create/core-values", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Write a value" }).click();
    await page.keyboard.type("Tool care");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Value options" }).click();
    await page.getByRole("menuitem", { name: "Customize" }).click();
    const name = page.getByRole("dialog").getByRole("textbox").first();
    const heading = (value: string) =>
      dialog.getByRole("heading", { name: value });
    const customize = async () => {
      await dialog.getByRole("button", { name: "Value options" }).click();
      await page.getByRole("menuitem", { name: "Customize" }).click();
    };

    await name.fill("Tool sharing");
    await goBackInDialog(page);
    await page.getByRole("button", { name: "Discard", exact: true }).click();
    await expect(name).toHaveCount(0);
    await expect(heading("Tool care")).toBeVisible();

    const keep = page.getByRole("button", { name: "Keep", exact: true });
    for (const value of ["Tool sharing", "Seed sharing"]) {
      await customize();
      await name.fill(value);
      await goBackInDialog(page);
      await keep.click();
      await expect(keep).toHaveCount(0);
      await expect(heading(value)).toBeVisible();
    }
    await goBackInDialog(page);
    await keep.click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Seed sharing" }),
    ).toHaveAttribute("aria-pressed", "false");
    await expect(page).toHaveURL(/\/create\/core-values/);
  });
}

for (const width of [1280, 390]) {
  test(`leaving Customize asks about typed answers by keyboard at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    const open = page.getByRole("button", { name: "Customize", exact: true });
    const name = page
      .getByRole("dialog")
      .getByRole("textbox", { name: /what is your community called/i });
    const question = page.getByRole("dialog", {
      name: "Leave Customize without saving?",
    });

    await open.click();
    await expect(name).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await open.click();
    await name.fill("Fern Street Garden");
    await page.keyboard.press("Escape");
    await expect(question).toBeVisible();
    const leave = question.getByRole("button", { name: "Leave" });
    const keep = question.getByRole("button", { name: "Keep writing" });
    const [leaveBox, keepBox] = [
      (await leave.boundingBox())!,
      (await keep.boundingBox())!,
    ];
    expect(leaveBox.x + leaveBox.width).toBeLessThanOrEqual(keepBox.x);
    expect(keepBox.x + keepBox.width).toBeLessThanOrEqual(width);

    await keep.focus();
    await page.keyboard.press("Enter");
    await expect(question).toHaveCount(0);
    await expect(name).toHaveValue("Fern Street Garden");
    await expect(name).toBeFocused();

    await page.keyboard.press("Escape");
    await leave.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL(/\/create\/review-template\/consensus/);
  });
}

for (const width of [1280, 390]) {
  test(`an agreement of a template has the spaces of the editor at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Vouching", exact: true }).click();
    const title = page.getByRole("dialog").getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Vouching");
    await expect(title).toHaveCSS("font-size", "28px");
    await expect(title).toHaveCSS("line-height", "36px");
    const [toText, toSections] = await title.evaluate((heading) => {
      const text = heading.nextElementSibling!.getBoundingClientRect();
      const sections = heading
        .closest("[role=dialog]")!
        .querySelector("dl")!
        .getBoundingClientRect();
      return [
        text.top - heading.getBoundingClientRect().bottom,
        sections.top - text.bottom,
      ];
    });
    expect(toText).toBeCloseTo(8, 0);
    expect(toSections).toBeCloseTo(24, 0);
  });
}

for (const width of [1280, 390]) {
  test(`one-line fields are 44 tall at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await page.goto("/create/community-name", { waitUntil: "networkidle" });
    const name = page.getByRole("main").getByRole("textbox");
    expect((await name.boundingBox())!.height).toBe(44);
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Customize", exact: true }).click();
    for (const label of [/what is your community called/i, /where/i]) {
      const field = page
        .getByRole("dialog")
        .getByRole("textbox", { name: label });
      expect((await field.boundingBox())!.height).toBeCloseTo(44, 1);
    }
  });
}

for (const { width, height, apart } of [
  { width: 1280, height: 800, apart: 24 },
  { width: 390, height: 844, apart: 20 },
]) {
  test(`Customize has its fields ${apart} apart and the line on who can see the Rule under them at ${width}`, async ({
    page,
  }) => {
    await page.route("**/api/places/search", (route) =>
      route.fulfill({
        json: {
          places: [
            {
              id: 1,
              label: "Fernhill, Colorado",
              name: "Fernhill",
              county: null,
              state: "Colorado",
              country: "United States",
            },
          ],
        },
      }),
    );
    await page.setViewportSize({ width, height });
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Customize", exact: true }).click();
    const dialog = page.getByRole("dialog");
    // It rises as it opens, and two places are read one after the other.
    await expect
      .poll(() =>
        dialog.evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter(({ playState }) => playState === "running").length,
        ),
      )
      .toBe(0);
    const box = async (part: Locator) => (await part.boundingBox())!;
    const space = async (above: Locator, below: Locator) => {
      const { y, height: tall } = await box(above);
      return (await box(below)).y - y - tall;
    };

    const line = dialog.getByText(/^Only you can see your Rule until/);
    const hint = dialog.getByText("Optional. It does not appear on your Rule.");
    await expect(line).toHaveCSS("font-size", "14px");
    await expect(line).toHaveCSS("line-height", "20px");
    const parts = dialog.locator("form > *");
    await expect(parts).toHaveCount(5);
    for (let part = 1; part < 5; part++) {
      expect(await space(parts.nth(part - 1), parts.nth(part))).toBeCloseTo(
        apart,
        0,
      );
    }
    expect(await space(hint, line)).toBeCloseTo(apart, 0);

    if (width === 1280) {
      const body = await box(dialog.locator("[data-dialog-body]"));
      const { y, height: tall } = await box(line);
      expect(y + tall).toBeLessThanOrEqual(body.y + body.height);
    }

    await dialog.getByRole("textbox", { name: /where/i }).fill("Fern");
    const choices = dialog.getByRole("group", { name: "Places to pick from" });
    await expect(choices).toBeVisible();
    expect(await space(hint, choices)).toBeCloseTo(12, 0);
    expect(await space(choices, line)).toBeCloseTo(apart, 0);
  });
}

for (const label of [/what is your community called/i, /where/i]) {
  test(`Enter in ${label} continues to values with focus on the step`, async ({
    page,
  }) => {
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Customize", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").first().fill("Fern Street Garden");
    await dialog.getByRole("textbox", { name: label }).press("Enter");
    await expect(page).toHaveURL(/\/create\/core-values/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(document.activeElement?.closest("main"))),
      )
      .toBe(true);
  });
}

test("Enter saves a changed community name and focus returns to it", async ({
  page,
}) => {
  await page.addInitScript(
    (value) => localStorage.setItem("create-flow-anonymous", value),
    JSON.stringify(draft),
  );
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Edit Fern Street Garden" }).click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await field.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await field.fill("Juniper Row");
  await field.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit Juniper Row" }),
  ).toBeFocused();
});
