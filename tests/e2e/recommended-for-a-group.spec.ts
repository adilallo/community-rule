import { expect, test, type Page } from "@playwright/test";
import communitySize from "../../messages/en/create/community/communitySize.json";

/** What the kind and size of a community change, from the questions to the decks. */
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["sixteenToFifty"],
  selectedMaturityIds: ["established"],
};

const KIND = "What kind of community are you, mainly?";

async function openWith(page: Page, step: string, answers = {}) {
  await page.addInitScript(
    (draft) => {
      if (!localStorage.getItem("create-flow-anonymous"))
        localStorage.setItem("create-flow-anonymous", draft);
    },
    JSON.stringify({ ...DRAFT, ...answers }),
  );
  await page.goto(`/create/${step}`, { waitUntil: "networkidle" });
}

const savedDraft = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "{}"),
  );
const goOn = (page: Page) =>
  page.locator("footer").last().getByRole("button").last();

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`at ${viewport.width}`, () => {
    test.use({ viewport });

    test("each of the seven sizes can be picked", async ({ page }) => {
      await openWith(page, "community-size", { selectedCommunitySizeIds: [] });
      const sizes = page.getByRole("radiogroup").first().getByRole("radio");
      await expect(sizes).toHaveText(
        communitySize.communitySizes.map(({ label }) => label),
      );
      for (const { id, label } of communitySize.communitySizes) {
        const size = page.getByRole("radio", { name: label, exact: true });
        await size.click();
        await expect(size).toBeChecked();
        await expect
          .poll(async () => (await savedDraft(page)).selectedCommunitySizeIds)
          .toEqual([id]);
      }
    });

    test("a credit union can be picked with the keyboard", async ({ page }) => {
      await openWith(page, "community-structure");
      const kinds = page.getByRole("radiogroup", { name: KIND });
      const creditUnion = kinds.getByRole("radio", {
        name: "Credit union or consumer co-op",
      });
      await creditUnion.focus();
      await page.keyboard.press("Space");
      await expect(creditUnion).toBeChecked();
      await expect
        .poll(async () => (await savedDraft(page)).selectedOrganizationTypeIds)
        .toEqual(["creditUnion"]);
    });

    test("the six values for the kind come first, none picked", async ({
      page,
    }) => {
      await openWith(page, "core-values");
      const suggested = page.getByRole("list", {
        name: "Suggested for your kind of community",
      });
      await expect(suggested.getByRole("listitem")).toHaveText([
        "Community care",
        "Consensus",
        "Direct action",
        "Horizontalism",
        "Mutual aid",
        "Solidarity",
      ]);
      const others = page.getByRole("list", { name: "All other values" });
      await expect(others.getByRole("listitem").first()).toBeVisible();
      await expect(others.getByText("Solidarity", { exact: true })).toHaveCount(
        0,
      );
      expect((await savedDraft(page)).selectedCoreValueIds ?? []).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });

    test("an agreement for another kind of group says why it does not suit", async ({
      page,
    }) => {
      await openWith(page, "decision-approaches");
      await page.getByRole("button", { name: /^See all/ }).click();
      await page
        .locator('[data-card-id="hierarchical-decision-making"]')
        .click();
      const dialog = page.getByRole("dialog");
      const words =
        "Not recommended for your group. It is written for a business run by its owners.";
      const line = dialog.locator("p").filter({ hasText: words });
      await expect(line).toBeVisible();
      await expect(line.getByText("Not recommended for your group.")).toHaveCSS(
        "color",
        "rgb(255, 255, 255)",
      );
      const [gray, size, weight, over, under] = await line.evaluate((p) => {
        const { top, bottom } = p.getBoundingClientRect();
        const row = p
          .closest("[role=dialog]")!
          .querySelector('[id^="card-part-"]')!;
        return [
          getComputedStyle(p).color,
          getComputedStyle(p).fontSize,
          getComputedStyle(p).fontWeight,
          top - p.previousElementSibling!.getBoundingClientRect().bottom,
          row.getBoundingClientRect().top - bottom,
        ];
      });
      expect(gray).not.toBe("rgb(255, 255, 255)");
      expect([size, weight]).toEqual(["12px", "400"]);
      expect(over).toBeCloseTo(12, 0);
      expect(under).toBeCloseTo(24, 0);

      const add = dialog.getByRole("button", { name: "Add to Rule" });
      await expect(add).toHaveAccessibleDescription(words);
      await add.click();
      await expect(dialog).toHaveCount(0);
      const spoken = page.locator('[aria-live="polite"] p');
      await expect(spoken).toHaveText(["Added to your Rule"]);
      await expect(
        page.locator('[data-card-id="hierarchical-decision-making"]'),
      ).toBeFocused();
    });
  });
}

test("a draft with a size that is gone goes on at the size question", async ({
  page,
}) => {
  await openWith(page, "informational", {
    selectedCommunitySizeIds: ["thirteenToOneHundred"],
    currentStep: "communication-methods",
  });
  await goOn(page).click();
  await expect(page).toHaveURL(/\/create\/community-size$/);
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await goOn(page).click();
  await expect(page.getByText("Pick one to continue.").first()).toBeVisible();
  await expect(page).toHaveURL(/\/create\/community-size$/);
});
