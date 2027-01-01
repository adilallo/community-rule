import { test, expect, type Page } from "@playwright/test";
import communitySave from "../../messages/en/create/community/communitySave.json";
import chrome from "../../messages/en/components/controlsChrome.json";
import topNav from "../../messages/en/create/topNav.json";
import loginCopy from "../../messages/en/pages/login.json";

const DRAFT = { title: "Oak Street Garden" };
const EMAIL = "ana@example.org";
const words = communitySave.message;
// Says how the server was started. Read from the page, a lost line would pass.
const legalLine =
  process.env.E2E_TERMS === "true" || process.env.E2E_PRIVACY_POLICY === "true";

const exitButton = (page: Page) =>
  page.getByRole("button", { name: topNav.exit, exact: true });
const saveAndExit = (page: Page) =>
  page.getByRole("button", { name: topNav.saveAndExit, exact: true });

async function seedDraft(page: Page, draft: object = DRAFT) {
  await page.addInitScript((seed) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(seed));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, draft);
}

/** Answers every request for a link, so no mail is sent. */
async function answerLinks(
  page: Page,
  answers: { status: number; json: object }[] = [],
) {
  const asked: Record<string, unknown>[] = [];
  await page.route("**/api/auth/magic-link/request", async (route) => {
    asked.push(route.request().postDataJSON());
    await route.fulfill(answers.shift() ?? { json: { ok: true } });
  });
  return asked;
}

async function openDialog(page: Page) {
  await seedDraft(page);
  await page.goto("/create/review");
  await expect(page.getByText(DRAFT.title).first()).toBeVisible();
  await saveAndExit(page).click();
  const dialog = page.getByRole("dialog", {
    name: loginCopy.saveProgressTitle,
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function browserDraft(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() =>
    JSON.parse(window.localStorage.getItem("create-flow-anonymous") ?? "{}"),
  );
}

test("the first page reads Exit and leaves at once, until something is written", async ({
  page,
}) => {
  await page.goto("/create/community-name");
  await expect(exitButton(page)).toBeVisible();
  await page.getByRole("textbox").first().fill("Oak");
  await expect(saveAndExit(page)).toBeVisible();
  await page.getByRole("textbox").first().fill("");
  await exitButton(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Leave without an email goes home and keeps the answers in the browser", async ({
  page,
}) => {
  const dialog = await openDialog(page);
  await dialog
    .getByRole("button", { name: loginCopy.leaveWithoutEmail })
    .click();
  await expect(page).toHaveURL(/\/$/);
  expect((await browserDraft(page)).title).toBe(DRAFT.title);
  await expect(page.getByText(words.checkTitle)).toHaveCount(0);
});

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 639, height: 844 },
  { width: 640, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`Leave without an email has its place at ${width}`, async ({
    page,
    browserName,
  }) => {
    // A dialog that is still moving in has no fixed place to measure.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    const dialog = await openDialog(page);
    const leave = dialog.getByRole("button", {
      name: loginCopy.leaveWithoutEmail,
    });
    const send = dialog.getByRole("button", { name: loginCopy.sendMagicLink });
    await expect(leave).toHaveCount(1);
    const card = (await dialog.boundingBox())!;
    const leaveBox = (await leave.boundingBox())!;
    const sendBox = (await send.boundingBox())!;
    expect(sendBox.height).toBeCloseTo(38, 0);

    if (width < 640) {
      const legal = dialog.getByText(loginCopy.legalPrefix.trim());
      await expect(legal).toHaveCount(legalLine ? 1 : 0);
      const above = legalLine
        ? legal
        : dialog.getByText(loginCopy.saveProgressEmailHint);
      const aboveBox = (await above.boundingBox())!;
      expect(leaveBox.x).toBeCloseTo(aboveBox.x, 0);
      expect(leaveBox.y - (aboveBox.y + aboveBox.height)).toBeCloseTo(24, 0);
      expect(leaveBox.height).toBeGreaterThanOrEqual(24);
      expect(leaveBox.y + leaveBox.height).toBeLessThan(sendBox.y);
    } else {
      expect(leaveBox.height).toBeCloseTo(38, 0);
      expect(leaveBox.y).toBeCloseTo(sendBox.y, 0);
      expect(sendBox.x - (leaveBox.x + leaveBox.width)).toBeCloseTo(8, 0);
      const toEdge = card.x + card.width - (sendBox.x + sendBox.width);
      expect(toEdge).toBeCloseTo(24, 0);
    }

    // Safari tabs past buttons unless a system setting is on.
    if (browserName === "webkit") return;
    // Without an address Send is off, and Tab goes past it.
    await dialog.locator('input[type="email"]').fill(EMAIL);
    await leave.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(leave).toBeFocused();
    await expect(leave).not.toHaveCSS("box-shadow", "none");
    if (width < 640) return;
    await page.keyboard.press("Tab");
    await expect(send).toBeFocused();
  });
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`the X is the way back to the step at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const dialog = await openDialog(page);
    await expect(page.getByText("Keep writing")).toHaveCount(0);
    await dialog.getByRole("button", { name: chrome.closeDialog }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/create\/review$/);
  });
}

test("an address that got a link is not asked for again", async ({ page }) => {
  const asked = await answerLinks(page);
  const dialog = await openDialog(page);
  await dialog.locator('input[type="email"]').fill(EMAIL);
  await dialog.getByRole("button", { name: loginCopy.sendMagicLink }).click();
  await expect(
    page.getByRole("dialog", { name: loginCopy.successTitle }),
  ).toBeVisible();
  expect(asked).toHaveLength(1);
  expect(asked[0]).toMatchObject({
    email: EMAIL,
    draft: { ...DRAFT, communitySaveEmail: EMAIL },
  });
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/create/review");
  await saveAndExit(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect(asked).toHaveLength(2);
});

test("closing the sent message goes home", async ({ page }) => {
  await answerLinks(page);
  const dialog = await openDialog(page);
  await dialog.locator('input[type="email"]').fill(EMAIL);
  await dialog.getByRole("button", { name: loginCopy.sendMagicLink }).click();
  await expect(
    page.getByRole("dialog", { name: loginCopy.successTitle }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  expect((await browserDraft(page)).title).toBe(DRAFT.title);
});

test.describe("a guest who gave an email on Save your progress", () => {
  async function giveEmail(page: Page) {
    const stored = "maya@example.org";
    await seedDraft(page, { ...DRAFT, communitySaveEmail: stored });
    await page.goto("/create/community-save");
    const field = page.locator('input[type="email"]');
    // The step fills this in itself once it runs. Text put in before can be lost.
    await expect(field).toHaveValue(stored);
    await field.fill(EMAIL);
    await page
      .getByRole("button", { name: "Send the link", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
  }
  const sentence = `A link is on its way to ${EMAIL}.`;

  for (const { name, answer } of [
    {
      name: "a new link goes out",
      answer: { status: 200, json: { ok: true } },
    },
    {
      name: "the first link is too new to send another",
      answer: {
        status: 429,
        json: {
          error: { code: "rate_limited", message: "Too many requests" },
          details: { retryAfterMs: 20_000 },
        },
      },
    },
  ]) {
    test(`is not asked again when ${name}, and Home names the address once`, async ({
      page,
    }) => {
      const asked = await answerLinks(page, [
        { status: 200, json: { ok: true } },
        answer,
      ]);
      await giveEmail(page);
      await saveAndExit(page).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByText(sentence, { exact: true })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(asked).toHaveLength(2);
      expect(asked[1]).toMatchObject({
        email: EMAIL,
        draft: { ...DRAFT, communitySaveEmail: EMAIL },
      });
      expect((await browserDraft(page)).title).toBe(DRAFT.title);

      await page.reload();
      await expect(
        page.getByRole("heading", { name: /Build the structure/ }),
      ).toBeVisible();
      await expect(page.getByText(sentence)).toHaveCount(0);
    });
  }

  test("stays on the step when the link cannot be sent", async ({ page }) => {
    await answerLinks(page, [
      { status: 200, json: { ok: true } },
      { status: 502, json: { error: { code: "mail_failed", message: "no" } } },
    ]);
    await giveEmail(page);
    await saveAndExit(page).click();
    await expect(page.getByText(communitySave.sendError)).toBeVisible();
    await expect(page).toHaveURL(/\/create\/review$/);
    await expect(saveAndExit(page)).toBeEnabled();
  });
});

test("a press before the session answers still opens the dialog", async ({
  page,
}) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route("**/api/auth/session", async (route) => {
    await held;
    await route.continue();
  });
  await seedDraft(page);
  const asked = page.waitForRequest("**/api/auth/session");
  await page.goto("/create/community-name");
  await asked;
  await page.getByRole("button", { name: /^(Exit|Save and exit)$/ }).click();
  answer();
  await expect(
    page.getByRole("dialog", { name: loginCopy.saveProgressTitle }),
  ).toBeVisible();
});
