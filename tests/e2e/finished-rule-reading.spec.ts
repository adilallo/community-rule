import { test, expect, type Page } from "@playwright/test";
import { stubDestructiveApis } from "./helpers";

const COLORS = {
  teal: "hsl(174, 97%, 89%)",
  lavender: "var(--color-surface-invert-brand-lavender)",
};

const finishedRule = (surfaceColor: string) => ({
  id: "11111111-2222-4333-8444-555555555555",
  title: "Juniper Street Food Share",
  summary: "Neighbors on Juniper Street who cook and share food twice a week.",
  document: {
    surfaceColor,
    sections: ["Values", "Communication", "Membership"].map((categoryName) => ({
      categoryName,
      entries: [
        {
          title: `${categoryName} entry`,
          body: "We look after one another. ".repeat(80),
        },
      ],
    })),
  },
});

const openFinishedRule = async (page: Page, surfaceColor: string) => {
  await stubDestructiveApis(page);
  await page.addInitScript(
    (rule) =>
      sessionStorage.setItem("createFlow.lastPublished", JSON.stringify(rule)),
    finishedRule(surfaceColor),
  );
  await page.goto("/create/completed");
  await expect(page.getByRole("region", { name: /Rule$/ })).toBeVisible();
};

for (const [width, height] of [
  [1280, 800],
  [390, 844],
]) {
  test.describe(`Reading a finished Rule at ${width}`, () => {
    test.beforeEach(({ page }) => page.setViewportSize({ width, height }));

    test("the keys scroll the Rule before anything is pressed", async ({
      page,
    }) => {
      await openFinishedRule(page, COLORS.teal);
      const first = page.getByRole("heading", { name: "Values entry" });
      const top = async () => (await first.boundingBox())!.y;
      const start = await top();

      await expect(async () => {
        await page.keyboard.press("PageDown");
        expect(await top()).toBeLessThan(start - 300);
      }).toPass();
      await page.keyboard.press("Home");
      await expect.poll(top).toBeCloseTo(start, 0);
      await page.keyboard.press("Space");
      await expect.poll(top).toBeLessThan(start - 300);
      await page.keyboard.press("End");
      await expect(
        page.getByRole("link", { name: "Tell an organizer what changed." }),
      ).toBeInViewport();
    });

    for (const [name, color] of Object.entries(COLORS)) {
      test(`the text sits on the Rule's ${name} color`, async ({ page }) => {
        await openFinishedRule(page, color);
        const fills = await page
          .getByText("We look after one another.")
          .first()
          .evaluate((text) => {
            const found: string[] = [];
            for (
              let box: Element | null = text;
              box && !box.classList.contains("section-tint");
              box = box.parentElement
            ) {
              const { backgroundColor, boxShadow } = getComputedStyle(box);
              found.push(backgroundColor, boxShadow);
            }
            return found.filter(
              (value) => !["rgba(0, 0, 0, 0)", "none"].includes(value),
            );
          });
        expect(fills).toEqual([]);
      });
    }

    test("the closing line comes after the last section at 16", async ({
      page,
    }) => {
      await openFinishedRule(page, COLORS.teal);
      const line = page.getByText(
        "Has your Rule changed how your community works? Tell an organizer what changed.",
      );
      await expect(line).toHaveCSS("font-size", "16px");
      const lastBottom = await page
        .locator('[data-name="Section"]')
        .last()
        .evaluate((section) => section.getBoundingClientRect().bottom);
      expect((await line.boundingBox())!.y).toBeGreaterThan(lastBottom);
    });

    test("the name and text take the size for the screen", async ({ page }) => {
      await openFinishedRule(page, COLORS.teal);
      const name = page.getByRole("heading", { level: 1 });
      const text = page.locator("h1:visible + p");
      const [nameSize, nameLine, textSize] =
        width < 640 ? ["28px", "36px", "16px"] : ["36px", "44px", "18px"];
      await expect(name).toHaveCSS("font-size", nameSize);
      await expect(name).toHaveCSS("line-height", nameLine);
      await expect(text).toHaveCSS("font-size", textSize);
      await expect(text).toHaveCSS("line-height", "24px");
    });
  });
}
