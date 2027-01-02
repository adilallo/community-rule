import { expect, test, type Locator, type Page } from "@playwright/test";
import { goBackInDialog } from "./helpers";

/**
 * One card of a deck from first draft to Rule and back, with a mouse and with
 * the keyboard alone. Needs no database: the draft is in the browser.
 */
const CARD = "Accounts and keys";
const cardOnDeck = (page: Page) =>
  page.locator('[data-card-id="accounts-and-keys"]');
/** The development server's own error window is a dialog too. */
const dialogOf = (page: Page) =>
  page.locator("[role=dialog]:not([data-nextjs-dialog])");
const button = (page: Page, name: string) =>
  dialogOf(page).getByRole("button", { name, exact: true });
const box = (page: Page) => dialogOf(page).getByRole("textbox");

type Press = (_page: Page, _target: Locator) => Promise<void>;

const byMouse: Press = (_page, target) => target.click();

/** On a Mac, Safari's Tab skips buttons unless Option is held. */
const pressTab = (page: Page) =>
  page.keyboard.press(
    page.context().browser()!.browserType().name() === "webkit"
      ? "Alt+Tab"
      : "Tab",
  );

/** Tabs on until the control has focus, so one that Tab never reaches fails. */
const byKeyboard: Press = async (page, target) => {
  await expect(target).toBeVisible();
  for (let i = 0; i < 90; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      await page.keyboard.press("Enter");
      return;
    }
    await pressTab(page);
  }
  throw new Error(`Tab never reached ${target}`);
};

/** Asked on leaving an agreement with new words. */
const question = (page: Page) =>
  page.getByRole("dialog", { name: "Keep your changes to this agreement?" });

async function answer(page: Page, press: Press, choice: string) {
  await press(
    page,
    question(page).getByRole("button", { name: choice, exact: true }),
  );
  await expect(dialogOf(page)).toBeHidden();
}

const seeAll = (page: Page, press: Press) =>
  press(page, page.getByRole("button", { name: /^See all/ }));

async function openDeck(page: Page, press: Press) {
  await page.goto("/create/communication-methods", {
    waitUntil: "networkidle",
  });
  await seeAll(page, press);
}

const windows = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

for (const viewport of windows) {
  test.describe(`${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const [name, press] of [
      ["a mouse", byMouse],
      ["the keyboard alone", byKeyboard],
    ] as const) {
      test(`a card is changed, saved, taken out and put back with ${name}`, async ({
        page,
      }) => {
        await openDeck(page, press);
        await press(page, cardOnDeck(page));

        await expect(button(page, "Generate draft")).toHaveCount(0);
        await press(page, button(page, "Norms"));
        await expect(
          dialogOf(page).getByRole("heading", { name: "Norms", exact: true }),
        ).toBeFocused();
        const library = await box(page).inputValue();
        expect(library.length).toBeGreaterThan(100);

        if (press === byMouse) await box(page).click();
        else {
          while (
            !(await box(page).evaluate((el) => el === document.activeElement))
          )
            await pressTab(page);
        }
        await page.keyboard.type("Ask Ana first. ");
        const written = await box(page).inputValue();
        expect(written).toContain("Ask Ana first. ");
        expect(written.length).toBeGreaterThan(library.length);
        await press(page, button(page, "Done"));
        await expect(button(page, "Norms")).toBeFocused();
        const ring = button(page, "Norms");
        if (press === byMouse)
          await expect(ring).toHaveCSS("box-shadow", "none");
        else await expect(ring).not.toHaveCSS("box-shadow", "none");
        await press(page, button(page, "Add to Rule"));
        await expect(dialogOf(page)).toHaveCount(0);
        await expect(cardOnDeck(page)).toBeFocused();

        await press(page, cardOnDeck(page));
        await press(page, button(page, "Deselect"));
        await expect(
          page.getByText(`${CARD} was removed from your Rule.`),
        ).toBeVisible();
        await press(
          page,
          page.getByRole("button", { name: "Undo", exact: true }),
        );

        await press(page, cardOnDeck(page));
        await expect(button(page, "Deselect")).toBeVisible();
        await press(page, button(page, "Norms"));
        await expect(box(page)).toHaveValue(written);
      });
    }

    test("Deselect is plain text and Remove is red", async ({ page }) => {
      const clear = "rgba(0, 0, 0, 0)";
      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      await button(page, "Add to Rule").click();
      await cardOnDeck(page).click();
      const deselect = button(page, "Deselect");
      await expect(deselect).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(deselect).toHaveCSS("outline-color", clear);
      await expect(deselect).toHaveCSS("background-color", clear);

      await button(page, "Add your own section").click();
      await button(page, "Text").click();
      const remove = button(page, "Remove");
      await expect(remove).toHaveCSS("color", "rgb(255, 106, 98)");
      await expect(remove).toHaveCSS("outline-color", "rgb(255, 106, 98)");
    });

    test("Escape leaves the section, then asks before new words are lost", async ({
      page,
    }) => {
      await openDeck(page, byKeyboard);
      await byKeyboard(page, cardOnDeck(page));
      await byKeyboard(page, button(page, "How it works"));
      await box(page).fill("Two people hold every key.");

      await page.keyboard.press("Escape");
      await expect(button(page, "How it works")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(question(page)).toBeVisible();
      // Escape on the question goes back to the agreement.
      await page.keyboard.press("Escape");
      await expect(question(page)).toBeHidden();

      await page.reload({ waitUntil: "networkidle" });
      await button(page, "How it works").click();
      await expect(box(page)).toHaveValue("Two people hold every key.");

      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await answer(page, byKeyboard, "Keep");
      await seeAll(page, byKeyboard);
      await byKeyboard(page, cardOnDeck(page));
      await expect(button(page, "How it works")).toHaveAccessibleDescription(
        "Finished. Two people hold every key.",
      );
    });

    test("Back leaves the section, then asks each time and stays on the deck", async ({
      page,
    }) => {
      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      await button(page, "How it works").click();
      await box(page).fill("Two people hold every key.");
      await goBackInDialog(page);
      await expect(button(page, "How it works")).toBeVisible();

      for (let i = 0; i < 2; i += 1) {
        await goBackInDialog(page);
        await expect(question(page)).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(question(page)).toBeHidden();
        await expect(button(page, "How it works")).toBeVisible();
      }
      await goBackInDialog(page);
      await answer(page, byMouse, "Discard");
      await expect(page).toHaveURL(/\/create\/communication-methods/);
    });

    test("kept words come back after Deselect and Undo, also after a reload", async ({
      page,
    }) => {
      await openDeck(page, byKeyboard);
      await byKeyboard(page, cardOnDeck(page));
      await byKeyboard(page, button(page, "How it works"));
      await box(page).fill("Two people hold every key.");
      await byKeyboard(page, button(page, "Done"));
      await byKeyboard(page, button(page, "Add to Rule"));

      await byKeyboard(page, cardOnDeck(page));
      await byKeyboard(page, button(page, "How it works"));
      await box(page).fill("Three people hold every key.");
      await byKeyboard(page, button(page, "Done"));
      await byKeyboard(page, button(page, "Close"));
      await answer(page, byKeyboard, "Keep");

      await byKeyboard(page, cardOnDeck(page));
      await byKeyboard(page, button(page, "Deselect"));
      await byKeyboard(
        page,
        page.getByRole("button", { name: "Undo", exact: true }),
      );
      await expect(cardOnDeck(page)).toBeFocused();

      // Reloaded with the agreement closed, so only Undo can have kept them.
      await page.reload({ waitUntil: "networkidle" });
      await seeAll(page, byKeyboard);
      await byKeyboard(page, cardOnDeck(page));
      await expect(button(page, "Deselect")).toBeVisible();
      await expect(button(page, "How it works")).toHaveAccessibleDescription(
        "Finished. Three people hold every key.",
      );

      // The Rule still has the saved words underneath.
      await byKeyboard(page, button(page, "Close"));
      await answer(page, byKeyboard, "Discard");
      await byKeyboard(page, cardOnDeck(page));
      await expect(button(page, "How it works")).toHaveAccessibleDescription(
        "Finished. Two people hold every key.",
      );
    });

    test("the close button and a press outside ask too, and Discard drops the words", async ({
      page,
    }) => {
      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      await button(page, "How it works").click();
      await box(page).fill("Two people hold every key.");
      await button(page, "Done").click();

      await button(page, "Close").click();
      await expect(question(page)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(question(page)).toBeHidden();

      // On a phone the agreement fills the screen, so there is no outside.
      if (viewport.width < 640) await button(page, "Close").click();
      else await page.mouse.click(4, 4);
      await answer(page, byMouse, "Discard");

      await cardOnDeck(page).click();
      await expect(
        button(page, "How it works"),
      ).not.toHaveAccessibleDescription(/Two people hold every key/);
      await button(page, "Close").click();
      await expect(dialogOf(page)).toBeHidden();
    });

    test("the circle, tick or plus is first in a row and only the arrow is at the right", async ({
      page,
    }) => {
      /** Where the pictures and the words sit, from the row's outer edges. */
      const places = (row: Locator) =>
        row.evaluate((el) => {
          const edge = el.getBoundingClientRect();
          const middle = edge.top + edge.height / 2;
          const words = [...el.children].find((c) => c.children.length === 2)!;
          return {
            pictures: [...el.querySelectorAll("svg")].map((svg) => {
              const r = svg.getBoundingClientRect();
              const x = r.left + r.width / 2;
              return {
                fromLeft: Math.round(x - edge.left),
                fromRight: Math.round(edge.right - x),
                offMiddle: Math.round(Math.abs(r.top + r.height / 2 - middle)),
              };
            }),
            words: Math.round(words.getBoundingClientRect().left - edge.left),
          };
        });

      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      const rows = async () => {
        const part = await places(button(page, "How it works"));
        expect(part.pictures).toHaveLength(2);
        expect(part.pictures[0]).toMatchObject({ fromLeft: 20, offMiddle: 0 });
        expect(part.pictures[1]).toMatchObject({ fromRight: 20, offMiddle: 0 });
        expect(part.words).toBe(40);
      };
      await expect(button(page, "How it works")).toBeVisible();
      await rows();
      await button(page, "How it works").click();
      await box(page).fill("Two people hold every key.");
      await button(page, "Done").click();
      await expect(button(page, "How it works")).toHaveAccessibleDescription(
        "Finished. Two people hold every key.",
      );
      await rows();

      const add = await places(button(page, "Add your own section"));
      expect(add.pictures).toHaveLength(1);
      expect(add.pictures[0]).toMatchObject({ fromLeft: 20, offMiddle: 0 });
      expect(add.words).toBe(40);
    });

    test("Close, Back, Edit and Add your own section are easy to press", async ({
      page,
    }) => {
      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      // A small round button takes presses 22 out from its middle.
      const takesPress = async (target: Locator) => {
        await expect(target).toBeVisible();
        const area = await target.evaluate((el) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          const x = left + width / 2;
          const y = top + height / 2;
          return [
            [x - 21, y],
            [x + 21, y],
            [x, y - 21],
            [x, y + 21],
          ].every(([px, py]) => {
            const hit = document.elementFromPoint(px, py);
            return hit === el || el.contains(hit);
          });
        });
        expect(area).toBe(true);
      };
      const add = button(page, "Add your own section");
      expect((await add.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await takesPress(button(page, "Edit name and summary"));
      if (viewport.width < 640) {
        await takesPress(button(page, "Close"));
        await button(page, "Norms").click();
        await takesPress(button(page, `Back to ${CARD}`));
      }
    });

    test("Edit name and summary stands in the top bar, and the title has the whole width", async ({
      page,
    }) => {
      const side = viewport.width < 640 ? 20 : 24;
      /** From the edges of the dialog, without its border. */
      const read = () =>
        dialogOf(page).evaluate((dialog) => {
          const box = dialog.getBoundingClientRect();
          const left = box.left + dialog.clientLeft;
          const right = left + dialog.clientWidth;
          const words = document.createRange();
          words.selectNodeContents(dialog.querySelector("#card-edit-name")!);
          const edit = words.getBoundingClientRect();
          const title = dialog.querySelector("h1")!.getBoundingClientRect();
          const close = dialog.querySelector("button")!.getBoundingClientRect();
          const head = dialog.querySelector("h1")!.parentElement!;
          const last = head.lastElementChild!;
          const row = dialog.querySelector('[id^="card-part-"]')!;
          return {
            editFromRight: right - edit.right,
            offMiddle:
              edit.top + edit.height / 2 - (close.top + close.height / 2),
            title: [title.left - left, right - title.right],
            toSections:
              row.getBoundingClientRect().top -
              last.getBoundingClientRect().bottom,
            last: last.textContent,
          };
        });
      const expectPlaces = async () => {
        const places = await read();
        expect(places.editFromRight).toBeCloseTo(side, 0);
        expect(Math.abs(places.offMiddle)).toBeLessThan(1);
        for (const edge of places.title) expect(edge).toBeCloseTo(side, 0);
        expect(places.toSections).toBeCloseTo(24, 0);
        return places.last;
      };

      await openDeck(page, byMouse);
      await cardOnDeck(page).click();
      expect(await expectPlaces()).not.toMatch(/^Recommended/);

      await button(page, "Edit name and summary").click();
      const name = dialogOf(page).getByRole("textbox", {
        name: "Name",
        exact: true,
      });
      // As long as a name can be.
      const long = "Who holds our accounts and who steps in for them";
      await name.fill(long);
      await button(page, "Done").click();
      await expect(
        dialogOf(page).getByRole("heading", { level: 1 }),
      ).toHaveText(long);
      await expect(button(page, "Edit name and summary")).toBeFocused();
      await expectPlaces();
      await pressTab(page);
      // The box around the sections is a stop of its own while it scrolls.
      if (
        !(await page.evaluate(() => document.activeElement!.matches("button")))
      )
        await pressTab(page);
      await expect(button(page, "Core principle and scope")).toBeFocused();
    });

    test("the line on why it is recommended stands 12 under the summary and 24 over the sections", async ({
      page,
    }) => {
      await page.addInitScript(
        (draft) => localStorage.setItem("create-flow-anonymous", draft),
        JSON.stringify({
          selectedOrganizationTypeIds: ["mutualAid"],
          selectedMaturityIds: ["growthStage"],
          selectedCommunitySizeIds: ["sixteenToFifty"],
        }),
      );
      await page.goto("/create/communication-methods", {
        waitUntil: "networkidle",
      });
      await page
        .locator("[data-card-id]")
        .filter({ hasText: "RECOMMENDED" })
        .first()
        .click();
      const line = dialogOf(page).getByText(/^Recommended\. /);
      await expect(line).toHaveCSS("font-size", "12px");
      await expect(line).toHaveCSS("line-height", "16px");
      const [over, under] = await line.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        const summary = element.previousElementSibling!;
        const row = element
          .closest("[role=dialog]")!
          .querySelector('[id^="card-part-"]')!;
        return [
          top - summary.getBoundingClientRect().bottom,
          row.getBoundingClientRect().top - bottom,
        ];
      });
      expect(over).toBeCloseTo(12, 0);
      expect(under).toBeCloseTo(24, 0);
    });
  });
}

/** An agreement of the community's own with a name, a text and one section of choices, left open in that section. */
async function writeClosingUp(page: Page, press: Press) {
  await openDeck(page, press);
  await press(
    page,
    page.getByRole("button", { name: "Write one", exact: true }),
  );
  const field = (name: string) =>
    dialogOf(page).getByRole("textbox", { name, exact: true });
  await field("Name this agreement").fill("Closing up");
  await field("What does your community do?").fill(
    "The last person out locks the door and texts the group chat.",
  );
  await press(page, button(page, "Add your own section"));
  await press(page, button(page, "Choices"));
  await field("Name this section").fill("Who can lock up");
  for (const choice of ["Any member", "Key holders"]) {
    await press(page, button(page, "Add a choice"));
    await field("Add a choice").fill(choice);
    await field("Add a choice").press("Enter");
    await expect(button(page, choice)).toHaveAttribute("aria-pressed", "true");
  }
}

for (const { viewport, side, width, text, section, line, last } of [
  {
    viewport: { width: 1280, height: 800 },
    side: 24,
    width: 512,
    text: 112,
    section: 392,
    line: { left: 11, top: 488, height: 30 },
    last: 542,
  },
  {
    viewport: { width: 390, height: 844 },
    side: 20,
    width: 350,
    text: 144,
    section: 424,
    line: { left: 4.5, top: 520, height: 38 },
    last: 582,
  },
]) {
  test.describe(`the community's own agreement at ${viewport.width}`, () => {
    test.use({ viewport });

    test("its fields, rows and buttons keep their places", async ({ page }) => {
      await writeClosingUp(page, byMouse);
      await button(page, "Done").click();
      const row = button(page, "Who can lock up");
      await expect(row).toBeFocused();
      await expect(row).toHaveAccessibleDescription(
        "Finished. Any member, Key holders",
      );
      await expect(button(page, "Generate draft")).toHaveCount(0);

      const dialog = (await dialogOf(page).boundingBox())!;
      const place = async (target: Locator) => {
        const box = (await target.boundingBox())!;
        return [box.x - dialog.x, box.y - dialog.y, box.width, box.height].map(
          Math.round,
        );
      };
      const field = (name: string) =>
        dialogOf(page).getByRole("textbox", { name, exact: true });
      // From the left, from the top, width and height.
      expect
        .soft(
          await place(
            dialogOf(page).getByRole("heading", { name: "Your own agreement" }),
          ),
          "title",
        )
        .toEqual([side, 72, width, 36]);
      expect
        .soft(await place(field("Name this agreement")), "name")
        .toEqual([side, 160, width, 44]);
      expect
        .soft(await place(field("What does your community do?")), "text")
        .toEqual([side, 256, width, text]);
      expect
        .soft(await place(row), "section")
        .toEqual([side, section, width, 72]);
      const more = (await button(page, "Add a summary line").boundingBox())!;
      // The plus stands on the margin, so the button hangs over it.
      expect
        .soft(more.x - dialog.x, "summary line, left")
        .toBeCloseTo(line.left, 1);
      expect
        .soft(Math.round(more.y - dialog.y), "summary line, top")
        .toBe(line.top);
      expect
        .soft(Math.round(more.height), "summary line, height")
        .toBe(line.height);
      expect
        .soft(await place(button(page, "Add your own section")), "last row")
        .toEqual([side, last, width, 68]);

      const add = (await button(page, "Add to Rule").boundingBox())!;
      expect.soft(add.height, "Add to Rule").toBe(38);
      expect
        .soft(dialog.x + dialog.width - add.x - add.width, "its right edge")
        .toBeCloseTo(side, 0);
      expect
        .soft(dialog.y + dialog.height - add.y - add.height, "under it")
        .toBeCloseTo(side, 0);
      expect
        .soft(Math.round(dialog.height), "dialog")
        .toBe(viewport.width === 1280 ? 696 : 844);
    });
  });
}

test.describe("a choice on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("one tap leaves it out, the next takes it back", async ({
    page,
    hasTouch,
  }) => {
    const byTap: Press = (_page, target) =>
      hasTouch ? target.tap() : target.click();
    await writeClosingUp(page, byTap);
    const member = button(page, "Any member");
    const holders = button(page, "Key holders");
    const tap = async (isPicked: boolean) => {
      await byTap(page, holders);
      await expect(holders).toHaveAttribute("aria-pressed", String(isPicked));
      await expect(member).toHaveAttribute("aria-pressed", "true");
    };

    const [first, second] = [
      (await member.boundingBox())!,
      (await holders.boundingBox())!,
    ];
    expect(Math.round(first.x)).toBe(20);
    expect(Math.round(first.height)).toBe(30);
    expect(Math.round(second.x - first.x - first.width)).toBe(8);

    await tap(false);
    expect(await holders.boundingBox()).toEqual(second);
    await tap(true);
    expect(await holders.boundingBox()).toEqual(second);
    await tap(false);

    await byTap(page, button(page, "Done"));
    const row = button(page, "Who can lock up");
    await expect(row).toHaveAccessibleDescription("Finished. Any member");
    await byTap(page, row);
    await expect(member).toHaveAttribute("aria-pressed", "true");
    await expect(holders).toHaveCount(0);
  });
});

test.describe("a section at its 8,000 characters", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("typing past the end shows the line that says so", async ({ page }) => {
    await openDeck(page, byMouse);
    await cardOnDeck(page).click();
    await button(page, "Norms").click();
    await box(page).fill("Ask one of us first. ".repeat(400).slice(0, 8000));
    // By hand, because a phone has no End key.
    await box(page).evaluate((el) => {
      const field = el as HTMLTextAreaElement;
      field.setSelectionRange(field.value.length, field.value.length);
    });
    await box(page).pressSequentially("a");
    await expect(
      dialogOf(page).getByText("The end of your text was left out."),
    ).toBeInViewport({ ratio: 1 });
  });
});

test.describe("a list that scrolls", () => {
  test.use({ viewport: { width: 1280, height: 560 } });

  test("a section starts at its top and gives the list its place back", async ({
    page,
  }) => {
    await openDeck(page, byMouse);
    await cardOnDeck(page).click();
    const scrolled = (row: string) =>
      button(page, row).evaluate(
        (el) => el.closest(".overflow-y-auto")!.scrollTop,
      );
    for (const [row, height] of [
      ["How it works", 72],
      ["Add your own section", 68],
    ] as const) {
      // Up to a rounding error: the dialog may still be rising.
      expect((await button(page, row).boundingBox())!.height).toBeCloseTo(
        height,
        2,
      );
    }

    await button(page, "Norms").scrollIntoViewIfNeeded();
    // Not with the wheel: Firefox glides on after it, and a phone has none.
    await button(page, "Norms").evaluate((el) =>
      el.closest(".overflow-y-auto")!.scrollBy(0, 40),
    );
    expect(await scrolled("Norms")).toBeGreaterThan(0);
    const place = await scrolled("Norms");
    await button(page, "Norms").click();
    expect(
      await box(page).evaluate(
        (el) => el.closest("div.overflow-y-auto")!.scrollTop,
      ),
    ).toBe(0);
    await box(page).fill("Ask first.");
    await button(page, "Done").click();
    await expect(button(page, "Norms")).toBeFocused();
    expect(await scrolled("Norms")).toBe(place);

    await button(page, "Core principle and scope").click();
    await button(page, "Next section").click();
    await expect(box(page)).toBeFocused();
    await button(page, "Next section").click();
    await expect(box(page)).toBeFocused();
    await expect(box(page)).toHaveValue("Ask first.");
    await button(page, "Done").click();
    await expect(button(page, "Norms")).toBeFocused();
    await expect(button(page, "Norms")).toBeInViewport({ ratio: 1 });
  });
});

test.describe("320 wide with text at twice its size", () => {
  test.use({
    viewport: { width: 320, height: 640 },
    contextOptions: { reducedMotion: "reduce" },
  });

  /** The sizes are in px, and every new element needs its own. */
  const doubleText = (page: Page) =>
    page.evaluate(async () => {
      const all = [...document.querySelectorAll("body *")].filter(
        (element) => element instanceof HTMLElement,
      );
      for (const { style } of all) {
        style.removeProperty("font-size");
        style.removeProperty("line-height");
      }
      const sizes = all.map((element) => {
        const { fontSize, lineHeight } = getComputedStyle(element);
        return { element, fontSize, lineHeight };
      });
      for (const { element, fontSize, lineHeight } of sizes) {
        element.style.fontSize = `calc(${fontSize} * 2)`;
        if (lineHeight !== "normal")
          element.style.lineHeight = `calc(${lineHeight} * 2)`;
      }
      // Twice: what measures itself answers in the next frame.
      for (let i = 0; i < 2; i += 1)
        await new Promise((resolve) => requestAnimationFrame(resolve));
    });

  /** Everything in the dialog that is cut off, on top of something else or too wide. */
  async function faults(page: Page) {
    await doubleText(page);
    return dialogOf(page).evaluate((dialog) => {
      const found: string[] = [];
      const wide = (element: Element) =>
        element.scrollWidth - element.clientWidth;
      if (wide(document.documentElement) > 0) found.push("the page is wider");
      if (wide(dialog) > 0) found.push("the dialog is wider");

      const seen = (element: Element) =>
        !element.closest(".sr-only, [inert], [aria-hidden=true]") &&
        getComputedStyle(element).visibility === "visible";
      const wordsOf = (element: Element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect();
      };
      for (const element of dialog.querySelectorAll("*")) {
        const hasWords = [...element.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue!.trim(),
        );
        // A row shows the start of its section on one line, at every size.
        if (!hasWords || !seen(element) || element.matches(".truncate"))
          continue;
        const { left, right } = wordsOf(element);
        if (left < 0 || right > innerWidth)
          found.push(`cut off: ${element.textContent}`);
      }

      const buttons = [...dialog.querySelectorAll("button")].filter(seen);
      for (const button of buttons) {
        const box = button.getBoundingClientRect();
        const words = button.querySelector(".truncate") ? box : wordsOf(button);
        if (words.top < box.top - 1 || words.bottom > box.bottom + 1)
          found.push(`higher than its button: ${button.textContent}`);
      }
      const head = dialog.firstElementChild!;
      const body = dialog.querySelector("[data-dialog-body]")!;
      const foot = body.nextElementSibling!;
      const parts = [head, body, foot].map((part) =>
        part.getBoundingClientRect(),
      );
      if (
        parts[0].bottom > parts[1].top + 1 ||
        parts[1].bottom > parts[2].top + 1 ||
        parts[2].bottom > innerHeight + 1
      )
        found.push("the top bar, the text and the buttons are on top of it");
      if (parts[1].height < 96) found.push("no room to read");
      const [title, content] = [...body.children].map((part) =>
        part.getBoundingClientRect(),
      );
      if (title.bottom > content.top + 1) found.push("the title is over it");
      for (const part of [head, foot]) {
        const inside = [...part.querySelectorAll("button")].filter(seen);
        for (const [index, one] of inside.entries()) {
          const a = one.getBoundingClientRect();
          const box = part.getBoundingClientRect();
          if (a.top < box.top - 1 || a.bottom > box.bottom + 1)
            found.push(`outside its bar: ${one.textContent}`);
          for (const other of inside.slice(index + 1)) {
            const b = other.getBoundingClientRect();
            if (
              a.left < b.right - 1 &&
              b.left < a.right - 1 &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1
            )
              found.push(`${one.textContent} over ${other.textContent}`);
          }
        }
      }
      return found;
    });
  }

  /** The last row can be scrolled to, and then stands over the buttons. */
  async function expectLastRowInReach(page: Page) {
    const last = dialogOf(page).locator(
      ":scope > [data-dialog-body] #card-add-part",
    );
    await last.scrollIntoViewIfNeeded();
    const buttons = dialogOf(page).locator(":scope > [data-dialog-body] + *");
    const row = (await last.boundingBox())!;
    expect(row.y + row.height).toBeLessThanOrEqual(
      (await buttons.boundingBox())!.y + 1,
    );
  }

  for (const [kind, step, card, line] of [
    ["recommended", "communication-methods", "", /^Recommended\. .+\.$/],
    [
      "not recommended",
      "decision-approaches",
      "hierarchical-decision-making",
      /^Not recommended for your group\. .+\.$/,
    ],
  ] as const) {
    test(`all of an agreement that is ${kind} can be read and used`, async ({
      page,
    }) => {
      await page.addInitScript(
        (draft) => localStorage.setItem("create-flow-anonymous", draft),
        JSON.stringify({
          selectedOrganizationTypeIds: ["mutualAid"],
          selectedScaleIds: ["local"],
          selectedMaturityIds: ["growthStage"],
          selectedCommunitySizeIds: ["sixteenToFifty"],
        }),
      );
      await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
      if (card) await seeAll(page, byMouse);
      await page
        .locator(card ? `[data-card-id="${card}"]` : "[data-card-id]")
        .filter(card ? {} : { hasText: "RECOMMENDED" })
        .first()
        .click();
      expect(await faults(page)).toEqual([]);
      const reason = dialogOf(page).locator("h1 ~ p").last();
      await expect(reason).toHaveText(line);
      const [height, lineHeight] = await reason.evaluate((p) => [
        p.getBoundingClientRect().height,
        parseFloat(getComputedStyle(p).lineHeight),
      ]);
      expect(height).toBeGreaterThan(lineHeight * 1.5);
      await expect(reason).toHaveCSS("text-overflow", "clip");
      const sideways = await dialogOf(page)
        .locator("[data-dialog-body]")
        .evaluate((body) => body.scrollWidth - body.clientWidth);
      expect(sideways).toBe(0);
      await expectLastRowInReach(page);
    });
  }

  test("the top bar grows, a long word breaks and the buttons wrap", async ({
    page,
  }) => {
    await openDeck(page, byMouse);
    await cardOnDeck(page).click();
    await button(page, "Add to Rule").click();
    await cardOnDeck(page).click();
    await expect(button(page, "Deselect")).toBeVisible();
    expect(await faults(page)).toEqual([]);
    const edit = button(page, "Edit name and summary");
    const [bar, lines] = await edit.evaluate((element) => {
      const { lineHeight } = getComputedStyle(element);
      const words = document.createRange();
      words.selectNodeContents(element);
      return [
        element
          .closest("[role=dialog]")!
          .firstElementChild!.getBoundingClientRect().height,
        words.getBoundingClientRect().height / parseFloat(lineHeight),
      ];
    });
    expect(lines).toBeGreaterThan(1.5);
    expect(bar).toBeGreaterThan(48);

    await edit.click();
    const name = dialogOf(page).getByRole("textbox", {
      name: "Name",
      exact: true,
    });
    await name.fill("Nachbarschaftsversammlungsordnungen");
    expect(await faults(page)).toEqual([]);
    await button(page, "Done").click();
    expect(await faults(page)).toEqual([]);
    const title = dialogOf(page).getByRole("heading", { level: 1 });
    const room = await title.evaluate((h1) => h1.scrollWidth - h1.clientWidth);
    expect(room).toBeLessThanOrEqual(0);
    await expect(button(page, "Save")).toBeVisible();
    await expectLastRowInReach(page);

    await button(page, "Norms").click();
    expect(await faults(page)).toEqual([]);
  });

  test("an agreement of a template can be read", async ({ page }) => {
    await page.goto("/create/review-template/consensus", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "Vouching", exact: true }).click();
    expect(await faults(page)).toEqual([]);
  });
});
