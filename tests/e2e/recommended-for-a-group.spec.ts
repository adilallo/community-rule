import { expect, test, type Locator, type Page } from "@playwright/test";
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

/** Sizes are in px here, so a larger root size alone changes nothing. */
const doubleText = (page: Page) =>
  page.evaluate(() => {
    const sizes = [...document.querySelectorAll<HTMLElement>("main *")].map(
      (element) => {
        const { fontSize, lineHeight } = getComputedStyle(element);
        return { element, fontSize, lineHeight };
      },
    );
    for (const { element, fontSize, lineHeight } of sizes) {
      element.style.fontSize = `calc(${fontSize} * 2)`;
      if (lineHeight !== "normal")
        element.style.lineHeight = `calc(${lineHeight} * 2)`;
    }
  });

/** `room` is the width of the dialog without its margins. */
const measures = (line: Locator) =>
  line.evaluate((p: HTMLElement) => {
    const body = p.closest("[data-dialog-body]")!;
    return {
      width: p.offsetWidth,
      room: p.parentElement!.offsetWidth,
      rows: p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight),
      widestSummary: getComputedStyle(p.previousElementSibling!).maxWidth,
      sideways: Math.max(
        body.scrollWidth - body.clientWidth,
        document.documentElement.scrollWidth - innerWidth,
      ),
    };
  });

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

      const room = viewport.width === 1280 ? 512 : (await measures(line)).room;
      const filled = {
        width: room,
        room,
        rows: viewport.width === 1280 ? 1 : 2,
        widestSummary: "560px",
        sideways: 0,
      };
      expect(await measures(line)).toEqual(filled);

      const add = dialog.getByRole("button", { name: "Add to Rule" });
      await expect(add).toHaveAccessibleDescription(words);
      await add.click();
      await expect(dialog).toHaveCount(0);
      const spoken = page.locator('[aria-live="polite"] p');
      await expect(spoken).toHaveText(["Added to your Rule"]);
      await expect(
        page.locator('[data-card-id="hierarchical-decision-making"]'),
      ).toBeFocused();

      await page
        .locator('[data-card-id="hierarchical-decision-making"]')
        .click();
      await expect(
        dialog.getByRole("button", { name: "Deselect" }),
      ).toBeVisible();
      expect(await measures(line)).toEqual(filled);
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

for (const { width, height, isDouble } of [
  { width: 1280, height: 800, isDouble: false },
  { width: 390, height: 844, isDouble: false },
  { width: 320, height: 700, isDouble: true },
]) {
  test(`a business or a nonprofit, never both, and nothing moves at ${width}${isDouble ? " with double text" : ""}`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width, height });
    await openWith(page, "community-structure", {
      selectedOrganizationTypeIds: ["dao"],
    });
    const kinds = page.getByRole("radiogroup", { name: KIND });
    const others = page.getByRole("group", {
      name: "Anything else that fits?",
    });
    await expect(others).toBeVisible();
    if (isDouble) await doubleText(page);
    const business = others.getByRole("button", {
      name: /^(Select|Deselect) For-profit business$/,
    });
    const nonprofit = others.getByRole("button", {
      name: /^(Select|Deselect) Nonprofit$/,
    });
    const savedKinds = async () =>
      (await savedDraft(page)).selectedOrganizationTypeIds;
    const places = () =>
      page.locator("main").evaluate((main) =>
        [...main.querySelectorAll("button, legend, h1, p")].map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          // The columns scroll by themselves, and a press can scroll them.
          let scrolled = 0;
          for (let up = element.parentElement; up; up = up.parentElement)
            scrolled += up.scrollTop;
          return [x, y + scrolled, width, height].map(Math.round).join();
        }),
      );
    // Chips also fade, which moves nothing.
    const before = await places();

    await nonprofit.click();
    await expect(nonprofit).toHaveAttribute("aria-pressed", "true");
    await business.click();
    await expect(business).toHaveAttribute("aria-pressed", "true");
    await expect(nonprofit).toHaveAttribute("aria-pressed", "false");
    await expect.poll(savedKinds).toEqual(["dao", "forProfit"]);
    expect(await places()).toEqual(before);

    await kinds.getByRole("radio", { name: /Nonprofit$/ }).click();
    await expect(business).toHaveAttribute("aria-disabled", "true");
    await expect(business).toHaveAttribute("aria-pressed", "false");
    await expect(others).toMatchAriaSnapshot(
      `- button "Select For-profit business" [disabled]`,
    );
    await expect.poll(savedKinds).toEqual(["nonprofit"]);
    expect(await places()).toEqual(before);

    const first = others.getByRole("button").first();
    await first.focus();
    for (let tabs = 0; tabs < 20; tabs += 1) {
      if (await business.evaluate((chip) => chip === document.activeElement))
        break;
      await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    }
    await expect(business).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await business.click({ force: true });
    await expect(business).toHaveAttribute("aria-pressed", "false");
    expect(await savedKinds()).toEqual(["nonprofit"]);
    expect(await places()).toEqual(before);

    await kinds.getByRole("radio", { name: /For-profit business$/ }).click();
    await expect(nonprofit).toHaveAttribute("aria-disabled", "true");
    await expect(business).not.toHaveAttribute("aria-disabled", "true");
    expect(await places()).toEqual(before);
  });
}

for (const [first, second] of [
  ["forProfit", "nonprofit"],
  ["nonprofit", "forProfit"],
]) {
  test(`a saved draft with ${first} and ${second} opens with the first`, async ({
    page,
  }) => {
    await openWith(page, "community-structure", {
      selectedOrganizationTypeIds: [first, second, "collective"],
    });
    const others = page.getByRole("group", {
      name: "Anything else that fits?",
    });
    await expect(
      others.getByRole("button", { pressed: true }),
    ).toHaveAccessibleName("Deselect Collective");
    await others.getByRole("button", { name: "Select DAO" }).click();
    await expect
      .poll(async () =>
        [...(await savedDraft(page)).selectedOrganizationTypeIds].sort(),
      )
      .toEqual(["collective", "dao", first]);
  });
}
