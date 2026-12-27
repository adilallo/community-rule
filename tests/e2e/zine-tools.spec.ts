import { expect, test, type Page } from "@playwright/test";

const CONFLICTS = "/blog/resolving-active-conflicts";
const NEW_MEMBERS = "/blog/integrating-new-members-without-dilution";
const LEAVING = "/blog/the-price-of-leaving";
const KEYS = "/blog/operational-security-mutual-aid";
const BURNOUT = "/blog/avoiding-burnout-sustainability-in-the-ruins";
const CHAOS = "/blog/how-chaos-concentrates-control";
const DECISIONS = "/blog/making-decisions-without-hierarchy";
const WHO_KNEW = "/blog/knowledge-management-and-institutional-amnesia";
const SEASONS = "/blog/not-all-at-once";
const TOMORROW = "/blog/digital-mediation-and-the-death-of-nuance";

const WIDTHS = [320, 390, 768, 1280];

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(path, { waitUntil: "networkidle" });
}

const kept = (page: Page) =>
  page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.startsWith("zine-")),
  );

for (const width of WIDTHS) {
  test.describe(`at ${width}`, () => {
    test("the card keeps its answers only while the box is ticked", async ({
      page,
    }) => {
      await open(page, CONFLICTS, width);
      const first = page.getByRole("textbox", { name: "Who hears conflicts" });
      const box = page.getByRole("checkbox", { name: "Save on this device" });
      const card = page.locator("#the-order");

      await first.fill("Ana and Femi");
      await expect(card).toContainText("Ana and Femi");
      expect(await kept(page)).toEqual([]);

      await box.focus();
      await page.keyboard.press("Space");
      await expect(box).toBeChecked();
      await page.reload({ waitUntil: "networkidle" });
      await expect(first).toHaveValue("Ana and Femi");
      await expect(card).toContainText("Ana and Femi");

      await box.click();
      expect(await kept(page)).toEqual([]);
      await expect(first).toHaveValue("Ana and Femi");

      await page.getByRole("button", { name: "Clear", exact: true }).click();
      await expect(first).toHaveValue("");
      await expect(first).toBeFocused();
      await expect(card).not.toContainText("Ana and Femi");
    });

    test("Print the card puts only the card on paper", async ({ page }) => {
      await page.addInitScript(() => {
        window.print = () => window.dispatchEvent(new Event("beforeprint"));
      });
      await open(page, CONFLICTS, width);
      await page.getByRole("button", { name: "Print the card" }).click();
      await page.emulateMedia({ media: "print" });
      const card = page.locator("#the-order");
      await expect(card).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
      await expect(page.locator("footer").last()).toBeHidden();
      await page.setViewportSize({ width, height: 100 });
      const height = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      expect(height).toBeLessThan((await card.boundingBox())!.height + 40);

      await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("a word keeps its marks and a blank its words", async ({ page }) => {
      await open(page, NEW_MEMBERS, width);
      const word = page
        .getByRole("listitem")
        .getByRole("button", { name: /marks/ })
        .first();
      const blank = page.getByRole("main").getByRole("textbox").first();

      await word.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Space");
      await expect(word).toHaveAccessibleName(/2 of 10/);
      await page.keyboard.press("Backspace");
      await expect(word).toHaveAccessibleName(/1 of 10/);
      await blank.fill("Tuesday");

      await page.reload({ waitUntil: "networkidle" });
      await expect(word).toHaveAccessibleName(/1 of 10/);
      await expect(blank).toHaveValue("Tuesday");
    });

    test("an amount changes both receipts and stays", async ({ page }) => {
      await open(page, LEAVING, width);
      const first = page.locator("#fee-receipt");
      const second = page.locator("#lowered-receipt");
      const debt = first.getByRole("textbox", { name: "TRAINING DEBT" });

      await debt.fill("500");
      await expect(first).toContainText("$8,640");
      await expect(second).toContainText("$8,640");
      await expect(second).toContainText("$2,980");
      const box = second.getByRole("checkbox", { name: "TRAINING DEBT" });
      await box.focus();
      await page.keyboard.press("Space");
      await expect(box).not.toBeChecked();
      await expect(second).toContainText("$3,480");

      await page.reload({ waitUntil: "networkidle" });
      await expect(debt).toHaveValue("500");
      await expect(box).not.toBeChecked();

      await page.getByRole("button", { name: "Add a line" }).first().click();
      const added = first.getByRole("textbox", { name: "Exit fee" });
      await expect(added).toBeFocused();
      await added.fill("A lawyer");
      await expect(second).toContainText("A lawyer");
      await page.getByRole("button", { name: "Clear" }).first().click();
      await expect(added).toHaveCount(0);
      await expect(debt).toHaveValue("");
    });

    test("the giving sheet gets a row more and keeps it", async ({ page }) => {
      await open(page, LEAVING, width);
      const cells = page.locator("#giving-sheet textarea:visible");
      const before = await cells.count();
      await page.getByRole("button", { name: "Add a line" }).last().click();
      await expect(cells).toHaveCount(before + 4);
      await page.keyboard.type("Rosa");
      await page.reload({ waitUntil: "networkidle" });
      await expect(cells).toHaveCount(before + 4);
      await expect(cells.nth(before)).toHaveValue("Rosa");
    });

    test("the ten lines stay ticked", async ({ page }) => {
      await open(page, KEYS, width);
      const lines = page.getByRole("main").getByRole("checkbox");
      await expect(lines).toHaveCount(10);
      await lines.first().click();
      await lines.last().focus();
      await page.keyboard.press("Space");
      await page.reload({ waitUntil: "networkidle" });
      await expect(lines.first()).toBeChecked();
      await expect(lines.nth(1)).not.toBeChecked();
      await expect(lines.last()).toBeChecked();
      await lines.first().click();
      await page.reload({ waitUntil: "networkidle" });
      await expect(lines.last()).toBeChecked();
      await expect(lines.first()).not.toBeChecked();
    });

    test("the map joins, moves and keeps people", async ({ page }) => {
      await open(page, CHAOS, width);
      const map = page.locator("#blank-board");
      const person = (name: string) =>
        map.getByRole("button", { name: new RegExp(`^${name}, `) });

      await person("M1").click();
      await person("M2").focus();
      await page.keyboard.press("Enter");
      await expect(map.getByRole("status")).toHaveText("M1 and M2 joined.");
      await expect(map.locator("svg g path")).toHaveCount(1);

      await person("M5").scrollIntoViewIfNeeded();
      const from = (await person("M5").boundingBox())!;
      await page.mouse.move(from.x + 10, from.y + 10);
      await page.mouse.down();
      await page.mouse.move(from.x - 30, from.y - 30, { steps: 4 });
      await page.mouse.up();
      const to = (await person("M5").boundingBox())!;
      expect(to.x - from.x).toBeCloseTo(-40, 0);
      expect(to.y - from.y).toBeCloseTo(-40, 0);
      await expect(person("M5")).toHaveAttribute("aria-pressed", "false");

      await page.reload({ waitUntil: "networkidle" });
      await expect(person("M1")).toHaveAccessibleName("M1, joined to M2");
      await map.getByRole("button", { name: "Show the nine" }).click();
      await person("M2").click();
      await map.getByRole("button", { name: "Two weeks away" }).click();
      await expect(map.getByRole("status")).toContainText("6 cut off");
      await expect(
        map.getByRole("button", { name: "Back again" }),
      ).toBeEnabled();
    });

    test("each Print of zine 007 prints its own part", async ({ page }) => {
      await page.addInitScript(() => {
        window.print = () => window.dispatchEvent(new Event("beforeprint"));
      });
      await open(page, CHAOS, width);
      const prints = page
        .getByRole("main")
        .getByRole("button", { name: "Print", exact: true });
      const map = page.locator("#blank-board");
      const sheet = page.locator("#worksheet");
      await sheet.getByRole("textbox").first().fill("The bank login");

      await prints.first().click();
      await page.emulateMedia({ media: "print" });
      await expect(map).toBeVisible();
      await expect(sheet).toBeHidden();
      await page.emulateMedia({ media: "screen" });
      await prints.last().click();
      await page.emulateMedia({ media: "print" });
      await expect(sheet).toBeVisible();
      await expect(map).toBeHidden();
    });

    test("one drawing of zine 001 plays at a time, and nothing is asked for", async ({
      page,
    }) => {
      const sent: string[] = [];
      await open(page, DECISIONS, width);
      page.on("request", (request) => {
        // Pictures further down load as the page scrolls to a Play button.
        if (request.resourceType() !== "image") sent.push(request.url());
      });
      const play = page
        .getByRole("main")
        .getByRole("button", { name: /^Play/ });
      await expect(play).toHaveCount(7);
      await play.first().click();
      await expect(play.first()).toHaveAttribute("aria-pressed", "true");
      await play.nth(1).focus();
      await page.keyboard.press("Enter");
      await expect(play.first()).toHaveAttribute("aria-pressed", "false");
      await expect(play.nth(1)).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Enter");
      await expect(play.nth(1)).toHaveAttribute("aria-pressed", "false");
      expect(sent).toEqual([]);
    });

    test("the questions of zine 001 are kept, printed and cleared alone", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        window.print = () => window.dispatchEvent(new Event("beforeprint"));
      });
      await open(page, DECISIONS, width);
      const sheet = page.locator("#one-page");
      const answer = sheet.getByRole("textbox").first();
      const dollars = page.getByRole("textbox", {
        name: "Dollars from petty cash",
      });
      await answer.fill("The six who run the kitchen");
      await dollars.fill("50");
      await page.getByRole("radio", { name: "HARD TO UNDO" }).check();
      await page.reload({ waitUntil: "networkidle" });
      await expect(answer).toHaveValue("The six who run the kitchen");
      await expect(
        page.getByRole("radio", { name: "HARD TO UNDO" }),
      ).toBeChecked();

      await page.getByRole("button", { name: "Print", exact: true }).click();
      await page.emulateMedia({ media: "print" });
      await expect(sheet).toBeVisible();
      await expect(dollars).toBeHidden();
      await page.emulateMedia({ media: "screen" });
      await page
        .getByRole("button", { name: "Clear", exact: true })
        .last()
        .click();
      await expect(answer).toHaveValue("");
      await expect(answer).toBeFocused();
      await expect(dollars).toHaveValue("50");
    });

    test("a hill of zine 004 shows what one person takes along", async ({
      page,
    }) => {
      await open(page, WHO_KNEW, width);
      const hill = (person: number) =>
        page.getByRole("button", { name: `Take away person ${person}` });
      const lost = page.getByText("?", { exact: true });
      await expect(hill(5)).toHaveAttribute("aria-pressed", "true");
      await expect(lost).toHaveCount(5);
      await hill(2).click();
      await expect(lost).toHaveCount(0);
      await hill(5).focus();
      await page.keyboard.press("Space");
      await expect(lost).toHaveCount(5);
      await page.keyboard.press("Space");
      await expect(hill(5)).toHaveAttribute("aria-pressed", "false");
      await expect(hill(5)).toBeFocused();
      await expect(lost).toHaveCount(0);
    });

    test("each part of zine 004 is kept, printed and cleared on its own", async ({
      page,
    }) => {
      await page.addInitScript(() => {
        window.print = () => window.dispatchEvent(new Event("beforeprint"));
      });
      await open(page, WHO_KNEW, width);
      const parts = ["#cards", "#questions", "#change"].map((id) =>
        page.locator(id),
      );
      for (const part of parts)
        await part.getByRole("textbox").first().fill("Rosa");
      await page.reload({ waitUntil: "networkidle" });

      for (const [index, part] of parts.entries()) {
        const first = part.getByRole("textbox").first();
        await expect(first).toHaveValue("Rosa");
        await part.getByRole("button", { name: "Print" }).click();
        await page.emulateMedia({ media: "print" });
        await expect(part).toBeVisible();
        await expect(parts[(index + 1) % 3]).toBeHidden();
        await page.emulateMedia({ media: "screen" });
        await part.getByRole("button", { name: "Clear" }).click();
        await expect(first).toHaveValue("");
        await expect(first).toBeFocused();
      }
    });

    test("the stair of zine 010 takes one step a season", async ({ page }) => {
      await page.addInitScript(() => {
        window.print = () => window.dispatchEvent(new Event("beforeprint"));
      });
      await open(page, SEASONS, width);
      const figure = page.locator("#six-steps");
      const press = (name: string) =>
        figure.getByRole("button", { name, exact: true }).click();
      const now = figure.locator('[aria-current="step"]');
      const nextSteps = figure.locator("li button");
      await expect(nextSteps).toHaveCount(5);
      await nextSteps.first().click();
      await expect(figure.getByRole("status")).toHaveText("Not all at once");
      await press("Wait a season");
      await figure.getByLabel("Our next step").fill("Buy a kettle");
      await press("Add");
      await expect(now).toContainText("Buy a kettle");
      await now.getByLabel("Check it on").fill("1 June");
      await page.reload({ waitUntil: "networkidle" });
      await expect(now).toContainText("Buy a kettle");
      await expect(now.getByLabel("Check it on")).toHaveValue("1 June");

      await press("Print");
      await page.emulateMedia({ media: "print" });
      await expect(now).toBeVisible();
      await expect(page.locator("#the-hour")).toBeHidden();
      await page.emulateMedia({ media: "screen" });
      await press("Take it back");
      await expect(
        figure.getByText("Buy a kettle", { exact: true }),
      ).toHaveCount(0);
      await press("Clear");
      await expect(now).toContainText("Season 1");
    });

    test("the loose cards of zine 010 move and turn", async ({ page }) => {
      await open(page, SEASONS, width);
      const card = page.getByRole("button", { name: "Dues." });
      await card.scrollIntoViewIfNeeded();
      const place = async () => {
        const box = (await card.boundingBox())!;
        return [box.x + box.width / 2, box.y + box.height / 2] as const;
      };
      const [x, y] = await place();
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y - 30, { steps: 4 });
      await page.mouse.up();
      const [movedX, movedY] = await place();
      expect(movedX).toBeCloseTo(x + 60, 0);
      expect(movedY).toBeCloseTo(y - 30, 0);

      const lies = await card.getAttribute("style");
      await card.press("Enter");
      await expect(card).not.toHaveAttribute("style", lies!);
      await card.press("ArrowLeft");
      expect((await place())[0]).toBeCloseTo(movedX - 16, 0);
    });

    test("the hour of zine 010 is kept until its Clear", async ({ page }) => {
      await open(page, SEASONS, width);
      const hour = page.locator("#the-hour");
      const fields = hour.getByRole("textbox");
      await fields.first().fill("Rosa");
      await fields.last().fill("1 June");
      await page.reload({ waitUntil: "networkidle" });
      await expect(fields.first()).toHaveValue("Rosa");
      await expect(fields.last()).toHaveValue("1 June");
      await hour.getByRole("button", { name: "Clear" }).click();
      await expect(fields.first()).toHaveValue("");
      await expect(fields.last()).toHaveValue("");
      await expect(fields.first()).toBeFocused();
    });

    test("the forms of zine 008 are gone after a reload", async ({ page }) => {
      await open(page, TOMORROW, width);
      const slip = page.getByRole("group", { name: "Slip 1" });
      const caller = slip.getByRole("textbox", { name: "Caller" });
      const noAnswer = slip.getByRole("checkbox").first();
      await caller.fill("Rosa");
      await noAnswer.check();

      const notes = page.getByRole("textbox", { name: "Week 1, notes" });
      const height = async () => (await notes.boundingBox())!.height;
      const empty = await height();
      await notes.fill("Bring the list. ".repeat(20));
      expect(await height()).toBeGreaterThan(empty);

      expect(await kept(page)).toEqual([]);
      await page.reload({ waitUntil: "networkidle" });
      await expect(caller).toHaveValue("");
      await expect(noAnswer).not.toBeChecked();
      await expect(notes).toHaveValue("");
    });

    for (const path of [
      CONFLICTS,
      NEW_MEMBERS,
      LEAVING,
      KEYS,
      BURNOUT,
      CHAOS,
      DECISIONS,
      WHO_KNEW,
      SEASONS,
      TOMORROW,
    ]) {
      test(`${path} does not scroll sideways`, async ({ page }) => {
        await open(page, path, width);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
      });
    }
  });
}

const LONG_WORD = "kitchencommittee".repeat(4);
/** Two figures, such as hours, stay on one line. */
const ROOM_TO_WRITE = 24;

for (const path of [
  CONFLICTS,
  NEW_MEMBERS,
  LEAVING,
  CHAOS,
  DECISIONS,
  WHO_KNEW,
  SEASONS,
  TOMORROW,
]) {
  test(`${path} holds a long word at every width`, async ({ page }) => {
    await open(page, path, 1280);
    const boxes = page.getByRole("main").locator("textarea:visible");
    expect(await boxes.count()).toBeGreaterThan(0);
    const narrowest = await boxes.evaluateAll((empty) =>
      Math.min(...empty.map((box) => box.getBoundingClientRect().width)),
    );
    expect(narrowest).toBeGreaterThan(ROOM_TO_WRITE);
    for (const box of await boxes.all()) await box.fill(`Rosa ${LONG_WORD}`);

    for (const width of [1280, 1100, 1024, 768, 640, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const faults = await page.evaluate(
        ([word, room]) => {
          const main = document.querySelector("main")!;
          const found: string[] = [];
          const leaves = ({ left, right }: DOMRect) =>
            left < 0 || right > document.documentElement.clientWidth;

          const fields = [
            ...main.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
              "textarea, input:not([type]), input[type=text]",
            ),
          ]
            .filter((field) => field.getClientRects().length > 0)
            .map((field) => ({
              field,
              name: field.getAttribute("aria-label") ?? field.id,
              box: field.getBoundingClientRect(),
            }));
          fields.forEach(({ field, name, box }, index) => {
            if (leaves(box)) found.push(`${name} leaves the page`);
            if (field.tagName === "TEXTAREA" && box.width <= room)
              found.push(`${name} has no room to write`);
            // Some lines are a few pixels taller than the box they are drawn in.
            if (
              field.tagName === "TEXTAREA" &&
              field.scrollHeight > field.clientHeight + 8
            )
              found.push(`${name} hides a line`);
            for (const other of fields.slice(index + 1))
              if (
                Math.min(box.right, other.box.right) -
                  Math.max(box.left, other.box.left) >
                  1 &&
                Math.min(box.bottom, other.box.bottom) -
                  Math.max(box.top, other.box.top) >
                  1
              )
                found.push(`${name} lies on ${other.name}`);
          });

          // What is typed also stands elsewhere, on the card of zine 005.
          const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) {
            const text = texts.currentNode;
            if (!text.textContent?.includes(word)) continue;
            const range = document.createRange();
            range.selectNodeContents(text);
            if (leaves(range.getBoundingClientRect()))
              found.push(
                `the word leaves the page in ${text.parentElement!.tagName}`,
              );
          }
          return found;
        },
        [LONG_WORD, ROOM_TO_WRITE] as const,
      );
      expect(faults, `at ${width}`).toEqual([]);
    }
  });
}

test("the card keeps its own answers when another tab saved first", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  const answer = (tab: Page, question: number) =>
    tab.locator(`#card-answer-${question}`);
  const box = (tab: Page) =>
    tab.getByRole("checkbox", { name: "Save on this device" });
  const showsAll = async (tab: Page) => {
    await expect(answer(tab, 1)).toHaveValue("Bo");
    await expect(answer(tab, 2)).toHaveValue("Cy");
    await expect(answer(tab, 3)).toHaveValue("Femi");
    await expect(box(tab)).toBeChecked();
  };

  await open(page, CONFLICTS, 1280);
  await open(other, CONFLICTS, 1280);
  await answer(page, 1).fill("Ana");
  await answer(page, 3).fill("Femi");
  await answer(other, 1).fill("Bo");
  await answer(other, 2).fill("Cy");

  await box(page).click();
  await expect(box(page)).toBeChecked();
  await expect(answer(other, 1)).toHaveValue("Bo");
  await expect(box(other)).not.toBeChecked();

  await box(other).click();
  await showsAll(other);
  await showsAll(page);
  for (const tab of [page, other]) {
    await tab.reload({ waitUntil: "networkidle" });
    await showsAll(tab);
  }
});

test("a long step of a group stays on its own stair", async ({ page }) => {
  await open(page, SEASONS, 1280);
  const figure = page.locator("#six-steps");
  await figure.getByRole("button", { name: "Wait a season" }).click();
  await figure
    .getByLabel("Our next step")
    .fill(`Buy ${LONG_WORD} and a kettle`);
  await figure.getByRole("button", { name: "Add", exact: true }).click();
  const step = figure.locator('[aria-current="step"]');
  await expect(step).toContainText(LONG_WORD);
  for (const width of [1280, 1100, 1024, 768, 640, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const [over, under] = await step.evaluate((element) => [
      element.scrollWidth - element.clientWidth,
      element.scrollHeight - element.clientHeight,
    ]);
    expect(over, `to the side at ${width}`).toBeLessThanOrEqual(1);
    expect(under, `down at ${width}`).toBeLessThanOrEqual(1);
  }
});
