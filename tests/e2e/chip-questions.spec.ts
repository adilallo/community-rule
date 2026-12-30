import { expect, test, type Locator } from "@playwright/test";

const type = (el: Locator) =>
  el.evaluate((node) => {
    const s = getComputedStyle(node);
    return `${s.fontSize} ${s.lineHeight} ${s.fontWeight}`;
  });

/** Left and right of the words themselves, and the line they stand on. */
const words = (el: Locator) =>
  el.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    node.append(mark);
    const line = mark.getBoundingClientRect().bottom;
    mark.remove();
    return { left: box.left, right: box.right, top: box.top, line };
  });

const QUESTIONS = [
  "What kind of community are you, mainly?",
  "How long your community has existed",
];

for (const width of [390, 639, 640, 1280]) {
  test(`puts Pick one by its question at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/create/community-structure");
    for (const question of QUESTIONS) {
      const group = page.getByRole("radiogroup", { name: question });
      const label = group.locator("p", { hasText: question });
      const hint = group.getByText("Pick one", { exact: true });
      const chip = group.getByRole("radio").first();
      expect(await type(hint)).toBe("12px 14px 500");
      expect(await type(hint)).toBe(await type(chip));
      const [q, h] = [await words(label), await words(hint)];
      if (width < 640) {
        expect(h.top).toBeGreaterThanOrEqual(q.line);
        expect(Math.abs(h.left - q.left)).toBeLessThan(1);
      } else {
        expect(Math.abs(h.left - q.right - 8)).toBeLessThan(1);
        expect(Math.abs(h.line - q.line)).toBeLessThan(1);
      }
    }
  });
}

test("a chip on community-size is 44 tall to press on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/create/community-size", { waitUntil: "networkidle" });
  const chips = page.getByRole("radiogroup").first().getByRole("radio");
  const isPressed = (chip: Locator, away: number) =>
    chip.evaluate((el, dy) => {
      const box = el.getBoundingClientRect();
      return el.contains(
        document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2 + dy,
        ),
      );
    }, away);
  // Rows are 12 apart, so between two of them the areas share the space.
  expect(await isPressed(chips.first(), -21)).toBe(true);
  expect(await isPressed(chips.last(), 21)).toBe(true);
});

for (const [step, width, look] of [
  ["community-structure", 390, "12px 14px 500"],
  ["community-structure", 1280, "12px 14px 500"],
  ["community-size", 390, "12px 14px 500"],
  ["community-size", 1280, "12px 14px 500"],
] as const) {
  test(`writes the error like the chips on ${step} at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() =>
      localStorage.setItem(
        "create-flow-anonymous",
        JSON.stringify({ title: "Fern Street Garden" }),
      ),
    );
    await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
    await page.locator("footer").last().getByRole("button").last().click();
    const error = page.getByText("Pick one to continue.").first();
    await expect(error).toBeVisible();
    expect(await type(error)).toBe(look);
    expect(await type(page.getByRole("radio").first())).toBe(look);
  });
}

for (const width of [390, 1280]) {
  test(`leaves 24 above the next question at ${width}, and a line for the error`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() =>
      localStorage.setItem(
        "create-flow-anonymous",
        JSON.stringify({ title: "Fern Street Garden" }),
      ),
    );
    await page.goto("/create/community-structure", {
      waitUntil: "networkidle",
    });
    const group = page.getByRole("radiogroup", { name: QUESTIONS[0] });
    const spaces = () =>
      group.evaluate((el) => {
        const chips = el.querySelector('[role="radio"]')!.parentElement!;
        const next = [...document.querySelectorAll("main p")].find(
          (p) => p.textContent === "Anything else that fits?",
        )!;
        const { bottom } = chips.getBoundingClientRect();
        const topOf = (item: Element | null) =>
          item && Math.round(item.getBoundingClientRect().top - bottom);
        return {
          error: topOf(el.querySelector('[role="alert"]')),
          next: topOf(next),
        };
      });
    expect(await spaces()).toEqual({ error: null, next: 24 });

    await page.locator("footer").last().getByRole("button").last().click();
    await expect(group.getByRole("alert")).toBeVisible();
    expect(await spaces()).toEqual({ error: 8, next: 46 });
  });
}
