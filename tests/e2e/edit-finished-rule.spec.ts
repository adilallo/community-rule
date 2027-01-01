import { expect, test, type Dialog, type Page } from "@playwright/test";
import questions from "../../messages/en/components/draftQuestion.json";
import cardDialog from "../../messages/en/create/customRule/cardDialog.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import finalReview from "../../messages/en/create/reviewAndComplete/finalReview.json";
import publish from "../../messages/en/create/reviewAndComplete/publish.json";
import { goBackInDialog } from "./helpers";

/**
 * Editing a finished Rule in a real browser against the local database. Each
 * test finishes its own invented Rule as a guest, so nothing is shared.
 */
const DRAFT_KEY = "create-flow-anonymous";
const OWN_CARD = "b7c0a9f3-0000-4000-8000-000000000001";

const words = {
  corePrinciple: "We say it plainly.",
  applicableScope: [],
  selectedApplicableScope: [],
};
const talk = {
  corePrinciple: "We talk in the open.",
  logisticsAdmin: "Post here.",
  codeOfConduct: "No pile-ons.",
};
const conflict = {
  ...words,
  processProtocol: "Talk, then mediate.",
  restorationFallbacks: "A panel.",
};

const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCoreValueIds: ["ecology", "art"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
    { id: "art", label: "Art", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
    art: { meaning: "We paint the sheds.", signals: "Bare walls." },
  },
  selectedCommunicationMethodIds: ["signal", OWN_CARD],
  communicationMethodDetailsById: { signal: talk, [OWN_CARD]: talk },
  customMethodCardMetaById: {
    [OWN_CARD]: {
      label: "Shed noticeboard",
      supportText: "Pinned by the door.",
    },
  },
  selectedMembershipMethodIds: ["open-admission"],
  membershipMethodDetailsById: {
    "open-admission": {
      eligibility: "Anyone.",
      joiningProcess: "Show up.",
      expectations: "Water the beds.",
    },
  },
  selectedDecisionApproachIds: ["lazy-consensus"],
  decisionApproachDetailsById: {
    "lazy-consensus": {
      ...words,
      stepByStepInstructions: "Post it.",
      objectionsDeadlocks: "A named block.",
    },
  },
  selectedConflictManagementIds: ["conflict-ladder", "peer-mediation"],
  conflictManagementDetailsById: {
    "conflict-ladder": conflict,
    "peer-mediation": conflict,
  },
};

let visitor = 0;

async function openTheEdit(page: Page) {
  // Finishing is limited to 8 a minute from one address.
  visitor += 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${visitor}` });
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [DRAFT_KEY, JSON.stringify(draft)],
  );
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await settle(page);
  await page.getByRole("button", { name: "Finish without inviting" }).click();
  await page.waitForURL(/\/create\/completed$/);
  await settle(page);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await expect(chip(page, "Shed noticeboard")).toBeVisible();
}

const main = (page: Page) => page.locator("[data-create-flow-main]");
const chip = (page: Page, name: string) =>
  main(page).getByRole("button", { name, exact: true });

async function rename(page: Page, from: string, to: string) {
  await page.getByRole("button", { name: `Edit ${from}`, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(to);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
}

async function takeOut(page: Page, name: string) {
  await chip(page, name).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Deselect" }).click();
  await expect(dialog).toBeHidden();
}

/** The question before changes that are not saved get lost. */
const leaving = (page: Page) =>
  page.getByRole("dialog", { name: questions.leaveEdit.title });

async function answerLeaving(page: Page, answer: "keep" | "proceed") {
  await leaving(page)
    .getByRole("button", { name: questions.leaveEdit[answer], exact: true })
    .click();
  await expect(leaving(page)).toHaveCount(0);
}

/** The dev overlay's badge can sit on top of it. */
const pressCancel = (page: Page) =>
  page
    .getByRole("button", { name: "Cancel", exact: true })
    .dispatchEvent("click");

/** Read by the page itself: its cookies are `Secure`, and a request from the test drops them on http. */
const readRule = (page: Page, id: string | null) =>
  page.evaluate(
    async (ruleId) => (await fetch(`/api/rules/${ruleId}`)).json(),
    id,
  );

const saved = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
    DRAFT_KEY,
  );

/** Hydration runs in effects, so let the page settle before reading it. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

/** Twice, because a reload that only spoils the stored copy shows on the next one. */
async function reload(page: Page) {
  for (let i = 0; i < 2; i += 1) {
    await page.reload({ waitUntil: "networkidle" });
    await settle(page);
  }
}

for (const step of ["final-review", "edit-rule"]) {
  test.describe(`on ${step}`, () => {
    test.beforeEach(async ({ page }) => {
      await openTheEdit(page);
      if (step === "final-review") {
        await page.goto("/create/final-review", { waitUntil: "networkidle" });
        await settle(page);
      }
    });

    test("a changed name survives a reload", async ({ page }) => {
      await rename(page, "Fern Street Garden", "Fern Street Farm");
      await reload(page);
      await expect(page.getByText("Fern Street Farm").first()).toBeVisible();
      expect((await saved(page)).title).toBe("Fern Street Farm");
    });

    test("a card with changed words survives a reload", async ({ page }) => {
      await page.evaluate((key) => {
        const now = JSON.parse(localStorage.getItem(key)!);
        now.communicationMethodDetailsById.signal.corePrinciple =
          "We talk on Sundays.";
        localStorage.setItem(key, JSON.stringify(now));
      }, DRAFT_KEY);
      await reload(page);
      expect(
        (await saved(page)).communicationMethodDetailsById.signal.corePrinciple,
      ).toBe("We talk on Sundays.");
    });

    for (const [kind, name] of [
      ["library card", "Signal"],
      ["community's own card", "Shed noticeboard"],
      ["only card in a part", "Open admission"],
      ["value", "Art"],
    ]) {
      test(`a removed ${kind} stays out, now and after a reload`, async ({
        page,
      }) => {
        await rename(page, "Fern Street Garden", "Fern Street Farm");
        await takeOut(page, name);
        await settle(page);
        await expect(chip(page, name)).toBeHidden();
        await reload(page);
        await expect(chip(page, name)).toBeHidden();
        expect((await saved(page)).title).toBe("Fern Street Farm");
      });
    }

    test("every card removed from one deck stays out", async ({ page }) => {
      await takeOut(page, "Signal");
      await takeOut(page, "Shed noticeboard");
      await settle(page);
      await reload(page);
      await expect(chip(page, "Signal")).toBeHidden();
      await expect(chip(page, "Shed noticeboard")).toBeHidden();
      expect((await saved(page)).selectedCommunicationMethodIds).toEqual([]);
    });

    test("a removed card stays out after a visit to a deck and Back", async ({
      page,
    }) => {
      await rename(page, "Fern Street Garden", "Fern Street Farm");
      await takeOut(page, "Open admission");
      await page
        .getByRole("button", { name: "Add a conflict management agreement" })
        .click();
      await page.waitForURL("**/create/conflict-management**");
      await settle(page);
      // The dev overlay's badge sits on top of Back.
      await page
        .getByRole("button", { name: "Back", exact: true })
        .dispatchEvent("click");
      await page.waitForURL(`**/create/${step}`);
      await settle(page);
      await expect(chip(page, "Open admission")).toBeHidden();
      expect((await saved(page)).title).toBe("Fern Street Farm");
    });

    test("a removed card stays out after Confirm on a deck", async ({
      page,
    }) => {
      await takeOut(page, "Shed noticeboard");
      await page
        .getByRole("button", { name: "Add a conflict management agreement" })
        .click();
      await page.waitForURL("**/create/conflict-management**");
      await settle(page);
      await page.getByRole("button", { name: "Confirm", exact: true }).click();
      await page.waitForURL(`**/create/${step}`);
      await settle(page);
      await expect(chip(page, "Shed noticeboard")).toBeHidden();
    });
  });
}

test("Save changes saves what the screen shows", async ({ page }) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await takeOut(page, "Shed noticeboard");
  await page.goto("/create/edit-rule", { waitUntil: "networkidle" });
  await settle(page);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.waitForURL("**/create/completed?ruleId=**");
  const id = new URL(page.url()).searchParams.get("ruleId");
  const { rule } = await readRule(page, id);
  expect(rule.title).toBe("Fern Street Farm");
  expect(
    rule.document.methodSelections.communication.map(
      (card: { id: string }) => card.id,
    ),
  ).toEqual(["signal"]);
});

test("Save changes on Edit your Rule leaves no draft behind", async ({
  page,
}) => {
  await openTheEdit(page);
  await page.goto("/create/edit-rule", { waitUntil: "networkidle" });
  await settle(page);
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.waitForURL("**/create/completed?ruleId=**");
  await settle(page);
  expect(await saved(page)).toEqual({});
});

test("the title of the edit starts where every step's does", async ({
  page,
}) => {
  await openTheEdit(page);
  for (const { top, ...size } of [
    { width: 1280, height: 800, top: 183 },
    { width: 768, height: 1024, top: 208 },
    { width: 390, height: 844, top: 93 },
  ]) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => {
        const title = page.getByRole("heading", { level: 1 });
        return Math.round((await title.boundingBox())!.y);
      })
      .toBe(top);
  }
});

test("a fresh browser fills the edit in from the finished Rule", async ({
  page,
}) => {
  await openTheEdit(page);
  await page.evaluate((key) => localStorage.removeItem(key), DRAFT_KEY);
  await page.goto("/create/edit-rule", { waitUntil: "networkidle" });
  await settle(page);
  await expect(page.getByText("Fern Street Garden").first()).toBeVisible();
  for (const name of [
    "Signal",
    "Shed noticeboard",
    "Open admission",
    "Ecology",
  ]) {
    await expect(chip(page, name)).toBeVisible();
  }
});

test("Manage Stakeholders keeps the edit after a reload", async ({ page }) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await takeOut(page, "Open admission");
  await page.goto(
    "/create/confirm-stakeholders?reviewReturn=edit-rule&manageStakeholders=1",
    { waitUntil: "networkidle" },
  );
  await settle(page);
  await reload(page);
  const now = await saved(page);
  expect(now.title).toBe("Fern Street Farm");
  expect(now.selectedMembershipMethodIds).toEqual([]);
});

test("a first draft survives two reloads of the review", async ({ page }) => {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [DRAFT_KEY, JSON.stringify(draft)],
  );
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await settle(page);
  await reload(page);
  await expect(chip(page, "Signal")).toBeVisible();
  expect((await saved(page)).title).toBe("Fern Street Garden");
});

test("Cancel drops the edit and does not touch the finished Rule", async ({
  page,
}) => {
  await openTheEdit(page);
  const last = () =>
    page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("createFlow.lastPublished")!),
    );
  const before = await last();
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await takeOut(page, "Open admission");
  await expect(page.getByRole("button", { name: /Exit|Invite/ })).toHaveCount(
    0,
  );
  await pressCancel(page);
  await answerLeaving(page, "proceed");
  await page.waitForURL(/\/create\/completed$/);
  await settle(page);
  expect(await last()).toEqual(before);
  expect(await saved(page)).toEqual({});
  const { rule } = await readRule(page, before.id);
  expect(rule.title).toBe("Fern Street Garden");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await settle(page);
  await expect(chip(page, "Open admission")).toBeVisible();
  await expect(page.getByText("Fern Street Garden").first()).toBeVisible();
});

for (const size of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`leaving at ${size.width}`, () => {
    test.use({ viewport: size });

    test("one agreement taken out: Cancel, the logo and Back all ask, and Keep editing keeps it", async ({
      page,
    }) => {
      await openTheEdit(page);
      await takeOut(page, "Open admission");
      await settle(page);
      const before = await saved(page);
      const ways = [
        () => pressCancel(page),
        () =>
          page
            .getByRole("banner")
            .getByRole("link", { name: "CommunityRule" })
            .click(),
        () => goBackInDialog(page),
        () => goBackInDialog(page),
      ];
      for (const leave of ways) {
        await leave();
        await expect(leaving(page)).toBeVisible();
        await answerLeaving(page, "keep");
        await settle(page);
        await expect(page).toHaveURL(/\/create\/edit-rule$/);
        await expect(chip(page, "Open admission")).toBeHidden();
        expect(await saved(page)).toEqual(before);
      }
    });

    test("the logo opens Home after Leave, and the changes are gone", async ({
      page,
    }) => {
      await openTheEdit(page);
      await rename(page, "Fern Street Garden", "Fern Street Farm");
      await settle(page);
      await page
        .getByRole("banner")
        .getByRole("link", { name: "CommunityRule" })
        .click();
      await answerLeaving(page, "proceed");
      await page.waitForURL(/\/$/);
      await settle(page);
      expect(await saved(page)).toEqual({});
      await page.goBack();
      await settle(page);
      await expect(page.getByText("Fern Street Farm")).toHaveCount(0);
    });

    test("an agreement opened and closed with Cancel is no change", async ({
      page,
    }) => {
      await openTheEdit(page);
      await chip(page, "Open admission").click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toBeHidden();
      await settle(page);
      await pressCancel(page);
      await page.waitForURL(/\/create\/completed$/);
      await expect(leaving(page)).toHaveCount(0);
    });
  });
}

test("Back after Leave does not bring the changes or the question back", async ({
  page,
}) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await settle(page);
  await goBackInDialog(page);
  await answerLeaving(page, "proceed");
  await page.waitForURL(/\/create\/completed$/);
  await settle(page);
  await expect(page.getByText("Fern Street Garden").first()).toBeVisible();
  await page.goBack();
  await settle(page);
  await expect(page.getByText("Fern Street Farm")).toHaveCount(0);
  await expect(leaving(page)).toHaveCount(0);
});

test("a visit to a deck does not switch the question off", async ({ page }) => {
  await openTheEdit(page);
  await takeOut(page, "Open admission");
  await page
    .getByRole("button", { name: "Add a conflict management agreement" })
    .click();
  await page.waitForURL("**/create/conflict-management**");
  await settle(page);
  await expect(leaving(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await settle(page);
  await goBackInDialog(page);
  await expect(leaving(page)).toBeVisible();
  await answerLeaving(page, "keep");
  await expect(page).toHaveURL(/\/create\/edit-rule$/);
});

test("the browser's Back from a deck opens the edit without the question", async ({
  page,
}) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await settle(page);
  await page
    .getByRole("button", { name: "Add a conflict management agreement" })
    .click();
  await page.waitForURL("**/create/conflict-management**");
  await settle(page);
  await page.goBack();
  await page.waitForURL(/\/create\/edit-rule$/);
  await settle(page);
  await expect(leaving(page)).toHaveCount(0);
  await expect(page.getByText("Fern Street Farm").first()).toBeVisible();

  await goBackInDialog(page);
  await expect(leaving(page)).toBeVisible();
});

test("the whole Rule shows the changes, and both ways back keep them", async ({
  page,
}) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await takeOut(page, "Open admission");
  await settle(page);
  const before = await saved(page);
  const link = page.getByRole("link", { name: finalReview.readWholeRule });
  for (const goBack of [
    () =>
      page
        .getByRole("banner")
        .getByRole("button", { name: "Back", exact: true })
        .click(),
    () => page.goBack(),
  ]) {
    await link.click();
    await page.waitForURL("**/create/read?reviewReturn=edit-rule");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fern Street Farm",
    );
    await expect(
      page.getByText("We tend the soil.", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Show up.")).toHaveCount(0);
    await settle(page);
    await expect(leaving(page)).toHaveCount(0);
    expect(await saved(page)).toEqual(before);

    await goBack();
    await page.waitForURL(/\/create\/edit-rule$/);
    await expect(link).toBeFocused();
    await settle(page);
    await expect(leaving(page)).toHaveCount(0);
    await expect(chip(page, "Open admission")).toBeHidden();
    expect(await saved(page)).toEqual(before);
  }

  // Leaving the edit itself still asks.
  await goBackInDialog(page);
  await expect(leaving(page)).toBeVisible();
  await answerLeaving(page, "keep");
  await expect(page).toHaveURL(/\/create\/edit-rule$/);
  expect(await saved(page)).toEqual(before);
});

test("a changed value asks about its own words first, and Cancel about the Rule after that", async ({
  page,
}) => {
  await openTheEdit(page);
  const value = page.getByRole("dialog", { name: "Ecology", exact: true });
  const aboutValue = page.getByRole("dialog", {
    name: cardDialog.leave.value.title,
  });
  const meaning = value.getByRole("button", {
    name: coreValues.detailModal.meaningLabel,
  });
  const words = value.getByRole("textbox");
  const changeMeaning = async (to: string) => {
    await chip(page, "Ecology").click();
    await meaning.click();
    await words.fill(to);
    await value.getByRole("button", { name: "Save", exact: true }).click();
    await expect(words).toHaveCount(0);
  };
  const answerValue = async (answer: "keep" | "discard") => {
    await expect(aboutValue).toBeVisible();
    await expect(leaving(page)).toHaveCount(0);
    await aboutValue
      .getByRole("button", { name: cardDialog.leave[answer], exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await settle(page);
    await expect(leaving(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/create\/edit-rule$/);
  };

  await changeMeaning("We tend the soil together.");
  await page.keyboard.press("Escape");
  await answerValue("keep");
  await pressCancel(page);
  await expect(aboutValue).toHaveCount(0);
  await answerLeaving(page, "keep");
  await chip(page, "Ecology").click();
  await expect(meaning).toContainText("We tend the soil together.");
  await page.keyboard.press("Escape");
  await answerValue("discard");

  // With a change in the Rule, Back has a question of its own under the value's.
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await changeMeaning("We tend every bed.");
  await goBackInDialog(page);
  await answerValue("discard");
  await goBackInDialog(page);
  await expect(aboutValue).toHaveCount(0);
  await answerLeaving(page, "proceed");
  await page.waitForURL(/\/create\/completed$/);
  await settle(page);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await chip(page, "Ecology").click();
  await expect(meaning).toContainText("We tend the soil.");
});

/** Opens a card, writes in one part of it and closes it with the words kept on it only. */
async function keepWordsOn(
  page: Page,
  { card, part, to }: { card: string; part: string; to: string },
) {
  await chip(page, card).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: part }).click();
  await dialog.getByRole("textbox").fill(to);
  await dialog.getByRole("button", { name: /^(Done|Save)$/ }).click();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: cardDialog.leave.keep, exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("Leave drops the words kept on this Rule, and those of a saved draft stay", async ({
  page,
}) => {
  const inCard = { card: "Signal", part: "How it works" };
  const inValue = {
    card: "Ecology",
    part: coreValues.detailModal.meaningLabel,
  };
  const expectWords = async ({ card }: { card: string }, text: string) => {
    await chip(page, card).click();
    await expect(
      page.getByRole("dialog", { name: card, exact: true }),
    ).toContainText(text);
  };
  const reviewTheDraft = async () => {
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [DRAFT_KEY, JSON.stringify(draft)],
    );
    await page.goto("/create/final-review", { waitUntil: "networkidle" });
    await settle(page);
  };
  const keptKeys = ["create-flow-kept-cards", "create-flow-kept-values"];

  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await reviewTheDraft();
  await keepWordsOn(page, { ...inCard, to: "Ask Ana first." });
  await keepWordsOn(page, { ...inValue, to: "We share every seed." });
  const kept = await page.evaluate(
    (keys) => keys.map((key) => [key, localStorage.getItem(key)!]),
    keptKeys,
  );

  await openTheEdit(page);
  // What Save and exit leaves: the draft is on the account, its words are here.
  await page.evaluate(
    (words) =>
      words.forEach(([key, value]) => localStorage.setItem(key, value)),
    kept,
  );
  await keepWordsOn(page, { ...inCard, to: "Two people hold the keys." });
  await keepWordsOn(page, { ...inValue, to: "We tend every bed." });
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await pressCancel(page);
  await answerLeaving(page, "proceed");
  await page.waitForURL(/\/create\/completed$/);
  await settle(page);

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await expectWords(inCard, "Post here.");
  await page.keyboard.press("Escape");
  await expectWords(inValue, "We tend the soil.");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await settle(page);
  await pressCancel(page);
  await page.waitForURL(/\/create\/completed$/);
  await expect(leaving(page)).toHaveCount(0);

  await reviewTheDraft();
  await expectWords(inCard, "Ask Ana first.");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: cardDialog.leave.keep, exact: true })
    .click();
  await expectWords(inValue, "We share every seed.");
});

test("a save that fails leaves the question on, and the next one saves", async ({
  page,
}) => {
  await openTheEdit(page);
  await rename(page, "Fern Street Garden", "Fern Street Farm");
  await settle(page);
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  let refused = 0;
  await page.route("**/api/rules/*", (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    refused += 1;
    return route.fulfill({ status: 503, json: {} });
  });
  await save.click();
  await expect(page.getByText(publish.changesNotSaved)).toBeVisible();
  expect(refused).toBe(1);

  for (let press = 0; press < 2; press += 1) {
    await goBackInDialog(page);
    await expect(leaving(page)).toBeVisible();
    await answerLeaving(page, "keep");
    await expect(page).toHaveURL(/\/create\/edit-rule$/);
  }
  expect((await saved(page)).title).toBe("Fern Street Farm");

  await page.unroute("**/api/rules/*");
  await save.click();
  await page.waitForURL("**/create/completed?ruleId=**");
  await expect(leaving(page)).toHaveCount(0);
});

/**
 * Leaves the page, says what that asked and comes back to it. Playwright's
 * Firefox never asks on `reload`, and its WebKit does not finish a close that
 * asks nothing.
 */
async function leaveAndReturn(page: Page, browserName: string) {
  const url = page.url();
  const asked: string[] = [];
  const answer = (dialog: Dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  };
  page.on("dialog", answer);
  let tab = page;
  if (browserName === "firefox") {
    const closed = page.waitForEvent("close");
    await page.close({ runBeforeUnload: true });
    await closed;
    tab = await page.context().newPage();
    await tab.goto(url, { waitUntil: "networkidle" });
  } else {
    await page.reload({ waitUntil: "networkidle" });
  }
  page.off("dialog", answer);
  await settle(tab);
  return { tab, asked };
}

test("a closed tab asks only while something is not saved, and a save asks nothing", async ({
  page,
  browserName,
}) => {
  await openTheEdit(page);
  await settle(page);
  const unchanged = await leaveAndReturn(page, browserName);
  expect(unchanged.asked).toEqual([]);

  await rename(unchanged.tab, "Fern Street Garden", "Fern Street Farm");
  await settle(unchanged.tab);
  const { tab, asked } = await leaveAndReturn(unchanged.tab, browserName);
  expect(asked).toEqual(["beforeunload"]);
  await expect(
    tab.getByRole("button", { name: "Edit Fern Street Farm", exact: true }),
  ).toBeVisible();

  await tab.getByRole("button", { name: "Save changes", exact: true }).click();
  await tab.waitForURL("**/create/completed?ruleId=**");
  await expect(leaving(tab)).toHaveCount(0);
  await settle(tab);
  expect((await leaveAndReturn(tab, browserName)).asked).toEqual([]);
});

test("a question left without an agreement says so", async ({ page }) => {
  await openTheEdit(page);
  const missing = main(page).getByText("No agreement yet. Add one to finish.");
  await expect(missing).toHaveCount(0);
  await takeOut(page, "Open admission");
  await expect(missing).toHaveCount(1);
  await expect(missing).toBeVisible();
});
