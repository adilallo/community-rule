import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Where things sit in a dialog, measured in a browser. Needs no database: the
 * draft is in the browser and the few calls a dialog makes are answered here.
 */
const DRAFT_KEY = "create-flow-anonymous";
const words = {
  corePrinciple: "We say it plainly.",
  applicableScope: [],
  selectedApplicableScope: [],
};
const draft = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
  },
  selectedCommunicationMethodIds: ["signal"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "Post here.",
      codeOfConduct: "No pile-ons.",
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
  selectedConflictManagementIds: ["peer-mediation"],
  conflictManagementDetailsById: {
    "peer-mediation": {
      ...words,
      processProtocol: "Talk, then mediate.",
      restorationFallbacks: "A panel.",
    },
  },
};

// A dialog that is still moving in has no fixed place to measure.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const saveDraft = (page: Page) =>
  page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [DRAFT_KEY, JSON.stringify(draft)],
  );

async function review(page: Page) {
  await saveDraft(page);
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("button", { name: "Edit Fern Street Garden" }),
  ).toBeVisible();
}
async function profile(page: Page, titles = ["Fern Street Garden"]) {
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "ana@example.org" } } }),
  );
  await page.route("**/api/rules/me", (route) =>
    route.fulfill({
      json: {
        rules: titles.map((title, i) => ({
          id: `r${i}`,
          title,
          summary: "We grow food together.",
          role: "owner",
          createdAt: "2026-12-01T10:00:00.000Z",
          updatedAt: "2026-12-01T10:00:00.000Z",
        })),
      },
    }),
  );
  await page.route("**/api/drafts/me", (route) =>
    route.fulfill({ json: { draft: null } }),
  );
  await page.goto("/profile", { waitUntil: "networkidle" });
}

const RULE = { id: "r0", title: "Fern Street Garden" };
const LINK = "http://127.0.0.1/rules/fern-street-garden";
/** The finished Rule's page, opened by its owner, with its link turned on. */
async function finished(page: Page, readers = ["rosa@example.org"]) {
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "ana@example.org" } } }),
  );
  await page.route("**/api/rules/r0/share", (route) =>
    route.fulfill({
      json: {
        share: {
          visibility: "shared_by_link",
          shareSlug: "fern-street-garden",
          shareUrl: LINK,
          shareUrlDisplay: "127.0.0.1/rules/fern-street-garden",
          title: RULE.title,
          ownerEmail: "ana@example.org",
          ownerInitials: "A",
          readers: readers.map((email, i) => ({
            id: `s${i + 1}`,
            email,
            initials: email[0].toUpperCase(),
            role: "reader",
          })),
          copyEnabled: true,
        },
      },
    }),
  );
  await page.addInitScript(
    ([key, value]) => sessionStorage.setItem(key, value),
    [
      "createFlow.lastPublished",
      JSON.stringify({
        ...RULE,
        summary: "We grow food together.",
        document: { sections: [] },
        finishedAt: "2026-12-01T10:00:00.000Z",
        ownerEmail: "ana@example.org",
      }),
    ],
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
}

type Dialogs = {
  name: string;
  heading: string | RegExp;
  sheet?: true;
  open: (_page: Page) => Promise<void>;
};
/** Below 640 Share is in the menu. */
async function share(page: Page) {
  const button = page.getByRole("button", { name: "Share", exact: true });
  const more = page.getByRole("button", { name: "More options" });
  await expect(button.or(more).first()).toBeVisible();
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole("menuitem", { name: "Share" }).click();
  } else await button.click();
}
const askToDelete = (page: Page) =>
  page
    .getByRole("button", { name: /^Delete (my |your )?account/i })
    .last()
    .click();

const dialogs: Dialogs[] = [
  {
    name: "Community name",
    heading: "What is your community called?",
    open: async (page) => {
      await review(page);
      await page
        .getByRole("button", { name: "Edit Fern Street Garden" })
        .click();
    },
  },
  {
    name: "Community description",
    heading: "What does your community do?",
    open: async (page) => {
      await review(page);
      await page
        .getByRole("button", { name: "Edit We grow food together." })
        .click();
    },
  },
  {
    name: "A value",
    heading: "Ecology",
    open: async (page) => {
      await review(page);
      await page.getByRole("button", { name: "Ecology", exact: true }).click();
    },
  },
  {
    name: "A card",
    heading: "Signal",
    open: async (page) => {
      await review(page);
      await page.getByRole("button", { name: "Signal", exact: true }).click();
    },
  },
  {
    name: "Save and exit",
    heading: "Save your progress?",
    open: async (page) => {
      await review(page);
      await page
        .getByRole("button", { name: "Save and exit", exact: true })
        .click();
    },
  },
  {
    name: "Ask an organizer",
    heading: "Ask an organizer",
    open: async (page) => {
      await page.goto("/about", { waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: /^Ask an organizer/ })
        .last()
        .click();
    },
  },
  {
    name: "Log in",
    heading: /log in/i,
    open: async (page) => {
      await page.goto("/login", { waitUntil: "networkidle" });
    },
  },
  {
    name: "Delete account",
    heading: /delete/i,
    open: async (page) => {
      await profile(page);
      await askToDelete(page);
    },
  },
  {
    name: "Change your email",
    heading: /email/i,
    open: async (page) => {
      await profile(page);
      await page.getByRole("button", { name: /change .*email/i }).click();
    },
  },
  {
    name: "Record your agreement",
    heading: "When and how you agreed",
    open: async (page) => {
      await finished(page);
      await page
        .getByRole("button", { name: "Add the date you agreed" })
        .click();
    },
  },
  {
    name: "Share with everyone listed",
    heading: "Share this Rule",
    open: async (page) => {
      await finished(page, ["rosa@example.org", "pat@example.org"]);
      await share(page);
      await page.getByRole("button", { name: "Show one more person" }).click();
      await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(
        3,
      );
    },
  },
  {
    name: "Turn off the link",
    heading: "Turn off the link?",
    sheet: true,
    open: async (page) => {
      await finished(page);
      await share(page);
      await page.getByRole("button", { name: "Turn off link" }).click();
    },
  },
  {
    name: "The question about a draft",
    heading: "Delete your draft and start a new Rule?",
    sheet: true,
    open: async (page) => {
      await saveDraft(page);
      await page.goto("/about", { waitUntil: "networkidle" });
      await page
        .getByRole("link", { name: "Create rule", exact: true })
        .filter({ visible: true })
        .first()
        .click();
      await page.getByRole("button", { name: "Start a new Rule" }).click();
    },
  },
];

const windows = [
  { width: 1280, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 640, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
];

const footerOf = (dialog: Locator) =>
  dialog.locator('[data-figma-node="22078:587758"]');

/** Left and right edge of everything a person can see, from the dialog's own edges. */
async function edges(dialog: Locator) {
  return dialog.evaluate((root) => {
    const card = root.getBoundingClientRect();
    const seen: { what: string; left: number; right: number }[] = [];
    const add = (what: string, box: DOMRect) => {
      if (box.width < 2 || box.height < 2) return;
      seen.push({
        what,
        left: box.left - card.left,
        right: card.right - box.right,
      });
    };
    // A button without an edge or a fill may hang: only its words count.
    const bare = (el: Element) => {
      const style = getComputedStyle(el);
      return (
        style.backgroundColor === "rgba(0, 0, 0, 0)" &&
        (style.outlineStyle === "none" ||
          style.outlineColor === "rgba(0, 0, 0, 0)")
      );
    };
    root
      .querySelectorAll(
        "button, input:not([type=checkbox]):not([tabindex='-1']), textarea, [role=combobox]",
      )
      .forEach((el) => {
        if (el.tagName === "BUTTON" && bare(el)) return;
        if (el.closest("[aria-hidden=true], .sr-only")) return;
        add(
          `${el.tagName.toLowerCase()} ${el.textContent?.trim() || el.getAttribute("aria-label") || ""}`,
          el.getBoundingClientRect(),
        );
      });
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode as Text;
      if (
        !node.data.trim() ||
        node.parentElement?.closest("[aria-hidden=true], .sr-only, textarea")
      )
        continue;
      // Word by word: the space at a line's end hangs over the edge and is not seen.
      for (const word of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        add(`"${word[0]}"`, range.getBoundingClientRect());
      }
    }
    return seen;
  });
}

/** The widest a paragraph may be, by its text size. */
const PARAGRAPH = { "12px": 440, "14px": 490, "16px": 560 };

for (const view of windows) {
  test.describe(`${view.width} by ${view.height}`, () => {
    test.use({ viewport: view });
    const phone = view.width < 640;
    const margin = phone ? 20 : 24;

    for (const item of dialogs) {
      test(`${item.name} keeps to its margins`, async ({ page }) => {
        await item.open(page);
        const dialog = page.getByRole("dialog").last();
        await expect(dialog).toBeVisible();
        const box = (await dialog.boundingBox())!;

        expect.soft(box.width, "width").toBe(phone ? view.width : 560);
        if (phone && !item.sheet)
          expect.soft(box.height, "fills the phone").toBe(view.height);

        const outside = (await edges(dialog)).filter(
          (part) => part.left < margin - 0.6 || part.right < margin - 0.6,
        );
        expect
          .soft(outside, `nothing nearer than ${margin} to either side`)
          .toEqual([]);

        const title = dialog
          .getByRole("heading", { name: item.heading })
          .first();
        const left = (locator: Locator) =>
          locator.evaluate((el) => el.getBoundingClientRect().left);
        expect
          .soft((await left(title)) - box.x, "heading on the margin")
          .toBeCloseTo(margin, 0);
        expect
          .soft(await title.evaluate((el) => getComputedStyle(el).fontSize))
          .toBe("28px");
        for (const field of await dialog
          .locator("input[type=text], input[type=email], textarea")
          .all()) {
          if (await field.isVisible())
            expect
              .soft((await left(field)) - box.x, "text box on the margin")
              .toBeCloseTo(margin, 0);
        }

        const paragraphs = await dialog
          .locator("p:visible")
          .evaluateAll((all) =>
            all.map((el) => {
              const words = document.createRange();
              words.selectNodeContents(el);
              return {
                text: el.textContent,
                size: getComputedStyle(el).fontSize,
                width: words.getBoundingClientRect().width,
              };
            }),
          );
        const tooWide = paragraphs.filter(
          ({ size, width }) =>
            width > PARAGRAPH[size as keyof typeof PARAGRAPH],
        );
        expect.soft(tooWide, "no line runs too long").toEqual([]);

        const footer = footerOf(dialog);
        await expect.soft(footer, "the shared button row").toHaveCount(1);
        if ((await footer.count()) !== 1) return;
        const buttons = footer.getByRole("button");
        const last = (await buttons.last().boundingBox())!;
        expect
          .soft(
            box.x + box.width - (last.x + last.width),
            "last button on the margin",
          )
          .toBeCloseTo(margin, 0);
        expect
          .soft(
            box.y + box.height - (last.y + last.height),
            "space under the buttons",
          )
          .toBeCloseTo(margin, 0);
        for (const button of await buttons.all()) {
          expect
            .soft((await button.boundingBox())!.height, "button height")
            .toBe(38);
        }
      });
    }

    test("Community name: Cancel and Save share one place and one width", async ({
      page,
    }) => {
      await dialogs[0].open(page);
      const dialog = page.getByRole("dialog");
      const button = footerOf(dialog).getByRole("button");
      await expect(button).toHaveCount(1);
      await expect(button).toHaveAccessibleName("Cancel");
      const before = await button.boundingBox();
      const height = (await dialog.boundingBox())!.height;
      await dialog.getByRole("textbox").press("End");
      await dialog.getByRole("textbox").pressSequentially("s");
      await expect(button).toHaveAccessibleName("Save");
      expect(await button.boundingBox()).toEqual(before);
      expect((await dialog.boundingBox())!.height).toBe(height);
      await expect(dialog.getByRole("textbox")).toBeFocused();
    });

    test("Discard question: both labels are one size on one line", async ({
      page,
    }) => {
      await dialogs[0].open(page);
      await page
        .getByRole("dialog")
        .getByRole("textbox")
        .pressSequentially("s");
      await page.keyboard.press("Escape");
      const ask = page.getByRole("dialog", {
        name: "Discard unsaved changes?",
      });
      const [keep, discard] = [
        ask.getByRole("button", { name: "Keep editing" }),
        ask.getByRole("button", { name: "Discard", exact: true }),
      ];
      const look = (locator: Locator) =>
        locator.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const style = getComputedStyle(el);
          return {
            size: style.fontSize,
            line: style.lineHeight,
            top: Math.round(range.getBoundingClientRect().top),
          };
        });
      expect(await look(keep)).toEqual(await look(discard));
    });

    test("Ask an organizer keeps its size when the send fails", async ({
      page,
    }) => {
      await page.route("**/api/organizer-inquiry", (route) => route.abort());
      await dialogs[5].open(page);
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Email address").fill("rosa@example.org");
      await dialog
        .getByLabel("Your question")
        .fill("Who holds the keys to our accounts?");
      const before = await dialog.boundingBox();
      const send = dialog.getByRole("button", { name: "Send question" });
      await send.click();
      const line = dialog.getByText(/We could not send that\./);
      await expect(line).toBeVisible();
      expect(await dialog.boundingBox()).toEqual(before);
      expect((await line.boundingBox())!.y).toBeLessThan(
        (await send.boundingBox())!.y,
      );
      expect(
        await line.evaluate((el) => [
          getComputedStyle(el).fontSize,
          getComputedStyle(el).lineHeight,
          getComputedStyle(el).color,
        ]),
      ).toEqual(["14px", "20px", "rgb(255, 106, 98)"]);
    });

    test("Tab goes through the bottom buttons left to right and stays in", async ({
      page,
    }) => {
      await dialogs[3].open(page);
      const dialog = page.getByRole("dialog");
      const names = await footerOf(dialog).getByRole("button").allInnerTexts();
      expect(names[0]).toBe("Deselect");
      await footerOf(dialog).getByRole("button").first().focus();
      await page.keyboard.press("Tab");
      await expect(footerOf(dialog).getByRole("button").nth(1)).toBeFocused();
      await page.keyboard.press("Tab");
      expect(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      ).toBe(true);
    });
  });
}

/**
 * What Copy link put on the clipboard. Only Chromium lets a test read the real
 * one, and the other browsers reject the permission by name, so there the page
 * gets a clipboard that keeps the text.
 */
async function clipboard(page: Page, browserName: string) {
  if (browserName === "chromium") {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    return () => page.evaluate(() => navigator.clipboard.readText());
  }
  const copied: string[] = [];
  await page.exposeFunction("keepCopied", (text: string) => copied.push(text));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (window as unknown as { keepCopied: unknown }).keepCopied,
      },
    }),
  );
  return async () => copied.at(-1);
}

for (const view of windows.filter(({ width }) => width < 640)) {
  test.describe(`Share at ${view.width} by ${view.height}`, () => {
    test.use({ viewport: view });

    async function openShare(page: Page) {
      await finished(page);
      await page.getByRole("button", { name: "Share", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Share this Rule" });
      const copy = dialog.getByRole("button", { name: "Copy link" });
      const done = footerOf(dialog).getByRole("button", { name: "Done" });
      await expect(copy).toBeEnabled();
      return { dialog, copy, done };
    }

    test("frame, link row and Done keep to their margins", async ({ page }) => {
      const { dialog, copy, done } = await openShare(page);
      expect(await dialog.boundingBox()).toEqual({ x: 0, y: 0, ...view });
      const bottom = (await done.boundingBox())!;
      expect(view.width - (bottom.x + bottom.width)).toBeCloseTo(20, 0);
      expect(bottom.height).toBe(38);
      expect(view.height - (bottom.y + bottom.height)).toBeCloseTo(20, 0);
      await expect(done).toBeInViewport({ ratio: 1 });

      await copy.scrollIntoViewIfNeeded();
      await expect(copy).toBeInViewport({ ratio: 1 });
      await expect(done).toBeInViewport({ ratio: 1 });
      const row = [
        (await dialog
          .getByRole("textbox", { name: "Anyone with the link" })
          .boundingBox())!,
        (await copy.boundingBox())!,
      ];
      expect(row[0].x).toBeCloseTo(20, 0);
      expect(row[1].x - (row[0].x + row[0].width)).toBeCloseTo(8, 0);
      expect(view.width - (row[1].x + row[1].width)).toBeCloseTo(20, 0);
      expect(row[1].y).toBeCloseTo(row[0].y, 0);
      expect(row[1].y + row[1].height).toBeLessThanOrEqual(bottom.y);
      for (const box of row) expect(box.height).toBe(44);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(view.width);
    });

    test("Copy link and Done work when pressed", async ({
      page,
      browserName,
    }) => {
      const copiedText = await clipboard(page, browserName);
      const { dialog, copy, done } = await openShare(page);
      const width = (await copy.boundingBox())!.width;
      await copy.click();
      const copied = dialog.getByRole("button", { name: "Copied" });
      await expect(copied).toBeInViewport({ ratio: 1 });
      expect((await copied.boundingBox())!.width).toBe(width);
      await expect(done).toBeInViewport({ ratio: 1 });
      expect(await copiedText()).toBe(LINK);
      await done.click();
      await expect(dialog).toHaveCount(0);
    });

    test("Copy link and Done work from the keyboard", async ({
      page,
      browserName,
    }) => {
      const copiedText = await clipboard(page, browserName);
      const { dialog, copy, done } = await openShare(page);
      await dialog.getByRole("button", { name: "Close" }).focus();
      const isFocused = (button: Locator) =>
        button.evaluate((el) => el === document.activeElement);
      for (let i = 0; i < 15 && !(await isFocused(copy)); i++)
        await page.keyboard.press("Tab");
      await expect(copy).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(done).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Enter");
      await expect(
        dialog.getByRole("button", { name: "Copied" }),
      ).toBeFocused();
      expect(await copiedText()).toBe(LINK);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(dialog).toHaveCount(0);
    });
  });
}

for (const view of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test(`Share keeps one height while its messages change at ${view.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(view);
    await finished(page);
    let refusal: { code?: string; message: string } | null = {
      code: "mail_failed",
      message: "no",
    };
    await page.route("**/api/rules/r0/stakeholders", (route) =>
      refusal
        ? route.fulfill({ status: 502, json: { error: refusal } })
        : route.fulfill({ json: { ok: true } }),
    );
    const phone = view.width < 640;
    await share(page);
    const dialog = page.getByRole("dialog", { name: "Share this Rule" });
    const field = dialog.getByRole("textbox", { name: "Add people by email" });
    const send = dialog.getByRole("button", {
      name: phone ? "Invite" : "Send invitations",
      exact: true,
    });
    await expect(field).toBeEnabled();
    await expect(send).toBeDisabled();
    let before = await dialog.boundingBox();
    const [box, button] = [
      (await field.boundingBox())!,
      (await send.boundingBox())!,
    ];
    expect([box.height, button.height]).toEqual([44, 44]);
    expect(button.y).toBeCloseTo(box.y, 0);
    const label = (await dialog
      .getByText("Add people by email")
      .boundingBox())!;
    expect(label.height).toBeCloseTo(20, 0);
    expect(box.y - label.y - label.height).toBeCloseTo(8, 0);
    await expect(field).toHaveAttribute("placeholder", "name@example.org");

    const says = async (words: string) => {
      const line = dialog.getByText(words);
      await line.scrollIntoViewIfNeeded();
      await expect(line).toBeInViewport({ ratio: 1 });
      expect(await dialog.boundingBox()).toEqual(before);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(view.width);
    };
    await field.fill("pat@example");
    await send.click();
    await says("Not an email address. Fix it or clear it.");
    await field.fill("pat@example.org");
    await send.click();
    await says(
      "The invitation did not send. Check your connection and try again.",
    );
    // A gateway's own 502 does not say whether the mail went out.
    refusal = { message: "no" };
    await send.click();
    await says("No answer came back. Try again to see if it was sent.");
    refusal = null;
    // From here neither the list nor a change of access gets an answer.
    await page.route("**/api/rules/r0/share", (route) =>
      route.fulfill({ status: 500, json: { error: { message: "no" } } }),
    );
    await send.click();
    await expect(
      dialog.getByRole("listitem").filter({ hasText: "pat@example.org" }),
    ).toContainText("Invitation sent");
    await expect(field).toBeFocused();
    // A second reader adds the line that counts the others.
    before = await dialog.boundingBox();
    await dialog.getByRole("button", { name: "Turn off link" }).click();
    const question = page.getByRole("dialog", { name: "Turn off the link?" });
    const asked = (await question.boundingBox())!;
    const places = async () => [
      await question
        .getByRole("button", { name: "Turn off link" })
        .boundingBox(),
      await question
        .getByRole("button", { name: "Keep the link on" })
        .boundingBox(),
    ];
    const buttons = await places();
    await question.getByRole("button", { name: "Turn off link" }).click();
    await expect(
      question.getByText(
        "That change did not save. Check your connection and try again.",
      ),
    ).toBeInViewport({ ratio: 1 });
    const failed = (await question.boundingBox())!;
    if (phone) {
      // The sheet grows upward, so nothing moves under the finger.
      expect(failed.y + failed.height).toBe(asked.y + asked.height);
      await expect(question.getByRole("heading")).toBeInViewport({ ratio: 1 });
    } else expect(failed).toEqual(asked);
    expect(await places()).toEqual(buttons);
    await question.getByRole("button", { name: "Keep the link on" }).click();
    expect(await dialog.boundingBox()).toEqual(before);
  });
}

for (const width of [320, 390, 1280]) {
  test(`Change your email keeps its buttons in place when red words come at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await profile(page);
    await page.getByRole("button", { name: /change .*email/i }).click();
    const dialog = page.getByRole("dialog");
    const send = dialog.getByRole("button", { name: "Send confirmation link" });
    const back = dialog.getByRole("button", { name: /Back to Profile/ });
    // Only the phone's sheet has the way back.
    const phone = width < 768;
    await expect(back).toBeVisible({ visible: phone });
    const buttons = phone ? [send, back] : [send];
    const places = () =>
      Promise.all(buttons.map(async (one) => (await one.boundingBox())!.y));
    const before = await places();

    for (const [address, words] of [
      ["ana.example.org", "That address has no @ in it."],
      ["ana@example", "Enter an email address like name@example.org."],
    ]) {
      await dialog.getByRole("textbox").fill(address);
      await expect(dialog.getByText(words)).toHaveCount(0);
      expect(await places()).toEqual(before);
      await send.click();
      await expect(dialog.getByText(words)).toBeVisible();
      expect(await places()).toEqual(before);
    }
  });
}

test("a short window scrolls the whole dialog", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await dialogs[5].open(page);
  const dialog = page.getByRole("dialog");
  const send = dialog.getByRole("button", { name: "Send question" });
  const heading = dialog.getByRole("heading", { name: "Ask an organizer" });
  await send.scrollIntoViewIfNeeded();
  await expect(send).toBeInViewport();
  await expect(heading).not.toBeInViewport();
});

test("the line above the buttons shows only while words scroll under it", async ({
  page,
}) => {
  const line = (dialog: Locator) =>
    footerOf(dialog).evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        parseFloat(style.borderTopWidth) > 0 &&
        style.borderTopColor !== "rgba(0, 0, 0, 0)"
      );
    });
  await page.setViewportSize({ width: 1280, height: 900 });
  await dialogs[5].open(page);
  expect(await line(page.getByRole("dialog"))).toBe(false);
  await page.setViewportSize({ width: 1280, height: 540 });
  await page
    .getByRole("dialog")
    .getByLabel("Your question")
    .fill("Who holds the keys?\n".repeat(12));
  const scrollTo = (top: number) =>
    page.getByLabel("Your question").evaluate((field, y) => {
      let area = field.parentElement!;
      while (getComputedStyle(area).overflowY !== "auto")
        area = area.parentElement!;
      area.scrollTo(0, y);
    }, top);
  await scrollTo(0);
  await expect.poll(() => line(page.getByRole("dialog"))).toBe(true);
  // WebKit brings the text cursor into view a moment after typing, which can
  // undo one scroll.
  await expect
    .poll(async () => {
      await scrollTo(1000);
      return line(page.getByRole("dialog"));
    })
    .toBe(false);
});

test("a long dialog stops at 752 tall and its words scroll by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await profile(page);
  await askToDelete(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("group")).toHaveCount(0);
  await profile(
    page,
    Array.from({ length: 24 }, (_, i) => `Fern Street Garden ${i + 1}`),
  );
  await askToDelete(page);
  await expect.poll(async () => (await dialog.boundingBox())!.height).toBe(752);
  const words = dialog.getByRole("group", { name: /delete/i });
  const top = () => words.evaluate((el) => el.scrollTop);
  await dialog.getByRole("button", { name: /close/i }).focus();
  await page.keyboard.press("Tab");
  await expect(words).toBeFocused();
  await page.keyboard.press("Home");
  await expect.poll(top).toBe(0);
  await page.keyboard.press("PageDown");
  await expect.poll(top).toBeGreaterThan(100);
  await page.keyboard.press("End");
  await expect
    .poll(() =>
      words.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop),
    )
    .toBeLessThan(2);
  await expect(words).toBeFocused();
});

const TOKEN = "a".repeat(64);
const pagesWithALink = [
  { name: "Log in", path: "/login" },
  { name: "Log in after a spent link", path: "/login?error=expired_link" },
  { name: "Confirm a login link", path: `/login/confirm?token=${TOKEN}` },
];

for (const { name, path } of pagesWithALink) {
  test(`${name}: the link sits 24 under the card, and both are centered`, async ({
    page,
  }) => {
    const dialog = page.getByRole("dialog");
    const link = page.getByRole("link", { name: /back to home/i }).last();
    for (const view of [
      { width: 640, height: 900 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(view);
      await page.goto(path, { waitUntil: "networkidle" });
      const card = (await dialog.boundingBox())!;
      const words = (await link.locator("..").boundingBox())!;
      expect.soft(words.y - (card.y + card.height)).toBeCloseTo(24, 0);
      const under = view.height - (words.y + words.height);
      expect.soft(Math.abs(card.y - under)).toBeLessThanOrEqual(1);
    }

    await page.setViewportSize({ width: 1280, height: 300 });
    const close = dialog.getByRole("button").first();
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 1 });
    expect((await dialog.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport({ ratio: 1 });
  });
}
