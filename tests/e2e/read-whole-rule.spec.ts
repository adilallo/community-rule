import { expect, test, type Page } from "@playwright/test";
import common from "../../messages/en/common.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import finalReview from "../../messages/en/create/reviewAndComplete/finalReview.json";
import topNav from "../../messages/en/create/topNav.json";
import { expectRuleTop, ruleTop, stubDestructiveApis } from "./helpers";

/** "Read the whole Rule": the link on Review, the page it opens and the way back. */
const DRAFT_KEY = "create-flow-anonymous";
const DRAFT = {
  title: "Juniper Street Food Share",
  communityContext:
    "Neighbors on Juniper Street who cook and share food twice a week.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
  },
  selectedCommunicationMethodIds: ["signal", "in-person-meetings"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "Post here.",
      codeOfConduct: "No pile-ons.",
    },
  },
  selectedMembershipMethodIds: ["open-admission", "vouching"],
  selectedDecisionApproachIds: ["lazy-consensus", "modified-consensus"],
  selectedConflictManagementIds: ["conflict-ladder", "mediation"],
};
const NEW_NAME = "Juniper Street Kitchen";
const SECTIONS = [
  "Values",
  "Communication",
  "Membership",
  "Decision-making",
  "Conflict management",
];
const WINDOWS = [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const;

const edit = (page: Page, title: string) =>
  page.getByRole("button", { name: `Edit ${title}`, exact: true });
const link = (page: Page) =>
  page.getByRole("link", { name: finalReview.readWholeRule, exact: true });
const bar = (page: Page) => page.getByRole("banner");
const back = (page: Page) =>
  bar(page).getByRole("button", { name: common.buttons.back, exact: true });
const nameOf = (page: Page) => page.getByRole("heading", { level: 1 });
const storedDraft = (page: Page) =>
  page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY);

async function openReview(page: Page, draft: object = DRAFT) {
  await stubDestructiveApis(page);
  await page.addInitScript(
    ([key, value]) => {
      // Once, so that a change on the page outlives a reload.
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    [DRAFT_KEY, JSON.stringify(draft)],
  );
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await expect(link(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function rename(page: Page) {
  const dialog = page.getByRole("dialog");
  await edit(page, DRAFT.title).click();
  await dialog.getByRole("textbox").fill(NEW_NAME);
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
}

async function read(page: Page) {
  await link(page).click();
  await page.waitForURL("**/create/read?reviewReturn=final-review");
  await expect(nameOf(page)).toBeVisible();
}

test("the link stands 16 under Review's text and looks like one", async ({
  page,
}) => {
  await openReview(page);
  for (const [width, height] of WINDOWS) {
    await page.setViewportSize({ width, height });
    const text = (await page.locator("h1:visible + p").first().boundingBox())!;
    const box = (await link(page).boundingBox())!;
    const at = `at ${width}`;
    expect(box.y - text.y - text.height, at).toBeCloseTo(16, 0);
    expect(box.x, at).toBeCloseTo(text.x, 0);
    expect(
      await link(page).evaluate((element) => {
        const { fontSize, lineHeight, textDecorationLine } =
          getComputedStyle(element);
        return `${fontSize}/${lineHeight} ${textDecorationLine}`;
      }),
      at,
    ).toBe("16px/24px underline");
  }
});

for (const [what, draft] of [
  ["with a description", DRAFT],
  ["without a description", { ...DRAFT, communityContext: "" }],
] as const) {
  test(`the page shows only the Rule and Back, ${what}`, async ({ page }) => {
    await openReview(page, draft);
    await read(page);
    await expect(nameOf(page)).toHaveText(DRAFT.title);
    await expect(
      page.locator("[data-name=Section]").getByRole("heading", { level: 2 }),
    ).toHaveText(SECTIONS);
    for (const words of [
      "We tend the soil.",
      "Bare beds.",
      "We talk in the open.",
      "Post here.",
      "No pile-ons.",
    ]) {
      await expect(page.getByText(words, { exact: true })).toBeVisible();
    }
    await expect(bar(page).getByRole("button")).toHaveText([
      common.buttons.back,
    ]);
    await expect(
      page.getByRole("button", { name: /^(Share|Export|Edit|Print|Download)/ }),
    ).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.getByRole("progressbar")).toHaveCount(0);

    for (const [width, height] of WINDOWS) {
      await page.setViewportSize({ width, height });
      await expectRuleTop(page, width, { below: 24 });
      const { description, status } = await ruleTop(page);
      expect(description !== null).toBe(draft.communityContext !== "");
      expect(status).toBeNull();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    }
  });
}

test("words changed on Review are on the page at once, also after a reload", async ({
  page,
}) => {
  await openReview(page);
  await rename(page);
  const dialog = page.getByRole("dialog");
  const save = dialog.getByRole("button", { name: "Save", exact: true });
  await page.getByRole("button", { name: "Ecology", exact: true }).click();
  await dialog
    .getByRole("button", { name: coreValues.detailModal.meaningLabel })
    .click();
  await dialog.getByRole("textbox").fill("We tend every bed.");
  // The first keeps the words on the value, the second puts them in the Rule.
  await save.click();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await save.click();
  await expect(dialog).toBeHidden();

  await read(page);
  const expectNewWords = async () => {
    await expect(nameOf(page)).toHaveText(NEW_NAME);
    // The closed dialog may still be fading out, with the same words in it.
    const words = page.getByText("We tend every bed.", { exact: true });
    await expect(words).toHaveCount(1);
    await expect(words).toBeVisible();
    await expect(page.getByText("We tend the soil.")).toHaveCount(0);
  };
  await expectNewWords();
  await page.reload({ waitUntil: "networkidle" });
  await expectNewWords();
  await back(page).click();
  await page.waitForURL(/\/create\/final-review$/);
  await expect(link(page)).toBeVisible();
});

for (const [width, height] of [
  [390, 640],
  [1280, 640],
]) {
  for (const [way, goBack] of [
    ["Back", (page: Page) => back(page).click()],
    ["the browser's Back", (page: Page) => page.goBack()],
  ] as const) {
    test(`reading saves nothing and ${way} comes back to the link at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openReview(page);
      const scrolled = () =>
        page
          .locator("[data-create-flow-main]")
          .evaluate((region) => region.scrollTop);
      await page.locator("[data-create-flow-main]").evaluate((region) => {
        region.scrollTop = 40;
      });
      expect(await scrolled()).toBe(40);
      const before = await storedDraft(page);
      const writes: string[] = [];
      page.on("request", (request) => {
        const { pathname } = new URL(request.url());
        if (request.method() !== "GET" && pathname.startsWith("/api/"))
          writes.push(`${request.method()} ${pathname}`);
      });

      await read(page);
      // Longer than a change takes to be stored.
      await page.waitForTimeout(1500);
      expect(await storedDraft(page)).toBe(before);

      await goBack(page);
      await page.waitForURL(/\/create\/final-review$/);
      await expect(link(page)).toBeFocused();
      await expect.poll(scrolled).toBe(40);
      await page.waitForTimeout(1500);
      expect(await storedDraft(page)).toBe(before);
      expect(writes).toEqual([]);
    });
  }
}

for (const [what, refuse] of [
  [
    "is full",
    () => {
      Storage.prototype.setItem = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
    },
  ],
  [
    "is blocked",
    () => {
      for (const name of ["localStorage", "sessionStorage"]) {
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException("denied", "SecurityError");
          },
        });
      }
    },
  ],
] as const) {
  test(`a change is there on the way and back while the storage ${what}`, async ({
    page,
  }) => {
    const notice = page
      .getByRole("alert")
      .filter({ hasText: topNav.noRoomTitle });
    await openReview(page);
    await page.evaluate(refuse);
    await rename(page);
    await expect(notice).toBeVisible();

    for (const goBack of [() => back(page).click(), () => page.goBack()]) {
      await read(page);
      await expect(nameOf(page)).toHaveText(NEW_NAME);
      await expect(notice).toHaveCount(0);
      await goBack();
      await page.waitForURL(/\/create\/final-review$/);
      await expect(edit(page, NEW_NAME)).toBeVisible();
      await expect(notice).toBeVisible();
    }
  });
}

test("a visit with no draft goes to the first step", async ({ page }) => {
  await stubDestructiveApis(page);
  await page.goto("/create/read");
  await page.waitForURL(/\/create\/informational$/);
});
