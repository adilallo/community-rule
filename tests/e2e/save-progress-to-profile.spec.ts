import { test, expect, type Page } from "@playwright/test";
import common from "../../messages/en/common.json";
import communitySave from "../../messages/en/create/community/communitySave.json";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import topNav from "../../messages/en/create/topNav.json";
import upload from "../../messages/en/components/logoUpload.json";
import loginCopy from "../../messages/en/pages/login.json";
import profileCopy from "../../messages/en/pages/profile.json";
import { browserDraft, confirmLink, readLinkFor, serverLog } from "./helpers";

const DRAFT = {
  title: "Oak Street Garden",
  communityContext: "We grow food on a shared lot.",
};

const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function openPhotoStepAsGuest(page: Page, seed = DRAFT): Promise<void> {
  await page.addInitScript((draft) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(draft));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, seed);
  await page.goto("/create/community-upload");
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Save your progress" }),
  ).toBeVisible();
}

/** A full page load would hide a second `main-content` left by an in-app step. */
async function markDocument(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as Window & { sameDocument?: boolean }).sameDocument = true;
  });
}

async function expectSameDocumentWithUniqueIds(page: Page): Promise<void> {
  expect(
    await page.evaluate(
      () => (window as Window & { sameDocument?: boolean }).sameDocument,
    ),
  ).toBe(true);
  await expectUniqueIds(page);
}

async function expectUniqueIds(page: Page): Promise<void> {
  const found = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    return {
      mainContent: ids.filter((id) => id === "main-content").length,
      repeated: ids.filter((id, index) => ids.indexOf(id) !== index),
    };
  });
  expect(found).toEqual({ mainContent: 1, repeated: [] });
}

async function browserDraftTitle(page: Page): Promise<unknown> {
  return (await browserDraft(page))?.title;
}

async function pendingSave(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const name = Object.keys(localStorage).find((key) =>
      key.startsWith("create-flow-transfer-pending"),
    );
    return name ? localStorage.getItem(name) : null;
  });
}

async function openLoginFromHeader(page: Page) {
  await page
    .getByRole("link", { name: /log in/i })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: loginCopy.title });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function goHomeByLogo(page: Page): Promise<void> {
  await page.getByRole("link", { name: "CommunityRule", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Build the structure/ }),
  ).toBeVisible();
}

test.describe("Save your progress to Profile", () => {
  test("a send that fails keeps the guest on the step with their draft, and Log in still opens", async ({
    page,
  }) => {
    await page.route("**/api/auth/magic-link/request", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: { code: "internal_error", message: "ECONNREFUSED 10.0.0.4" },
        }),
      }),
    );
    await openPhotoStepAsGuest(page);
    await markDocument(page);

    await page.locator('input[type="email"]').fill("ana@example.org");
    await page.getByRole("button", { name: "Send the link" }).click();

    await expect(page.getByText(communitySave.sendError)).toBeVisible();
    await expect(page.getByText("ECONNREFUSED")).toHaveCount(0);
    await expect(page).toHaveURL(/\/create\/community-save/);
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);
    await expectSameDocumentWithUniqueIds(page);

    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    await expectSameDocumentWithUniqueIds(page);

    await goHomeByLogo(page);
    await openLoginFromHeader(page);
    await expectSameDocumentWithUniqueIds(page);
  });

  test("Skip and Log in keep one page in the document and the draft in the browser", async ({
    page,
  }) => {
    await openPhotoStepAsGuest(page);
    await markDocument(page);

    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();

    await goHomeByLogo(page);
    await expectSameDocumentWithUniqueIds(page);
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);

    await openLoginFromHeader(page);
    await expectSameDocumentWithUniqueIds(page);
  });
});

/**
 * These send real links and create accounts, so they only run against a local
 * server on a throwaway database: E2E_SERVER_LOG names the file its output goes to.
 */
test.describe("Emailed links to Profile", () => {
  test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

  // One address may ask for a link only every few seconds.
  test.beforeEach(async ({ page }, testInfo) => {
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `e2e-${testInfo.testId}-${Date.now()}`,
    });
  });

  async function expectOneDraftInAccount(
    page: Page,
    title = DRAFT.title,
  ): Promise<void> {
    const response = await page.request.get("/api/drafts/me");
    expect(response.status()).toBe(200);
    expect((await response.json()).draft?.payload?.title).toBe(title);
  }

  async function sendSaveLink(page: Page, email: string): Promise<void> {
    await page.locator('input[type="email"]').fill(email);
    await page.getByRole("button", { name: "Send the link" }).click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
  }

  async function saveAndOpenProfile(page: Page): Promise<void> {
    await page.getByRole("button", { name: topNav.saveAndExit }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(profileCopy.draftSavedTitle)).toBeVisible();
    await expect(
      page.getByText(profileCopy.draftSavedDescription),
    ).toBeVisible();
    await expectSameDocumentWithUniqueIds(page);
    await expect(page.getByText(DRAFT.title)).toHaveCount(1);
    await expectUniqueIds(page);
    await expectOneDraftInAccount(page);
  }

  test("the link from Save your progress puts the draft in the account once", async ({
    page,
  }, testInfo) => {
    const email = `save-${testInfo.project.name}-${Date.now()}@example.org`;
    await openPhotoStepAsGuest(page);
    await page.locator('input[type="email"]').fill(email);
    await page.getByRole("button", { name: "Send the link" }).click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();

    const link = await readLinkFor(email);
    await confirmLink(page, link);
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    await markDocument(page);
    await expectOneDraftInAccount(page);
    await saveAndOpenProfile(page);

    await page.goto("/login");
    await expect(page).toHaveURL(/\/profile$/);

    await page.goto(link);
    await expect(
      page.getByRole("heading", { name: "You are already logged in" }),
    ).toBeVisible();
    await expectOneDraftInAccount(page);
  });

  test("logging in from the header after Skip keeps the draft, and saving it puts it in the account once", async ({
    page,
  }, testInfo) => {
    const email = `skip-${testInfo.project.name}-${Date.now()}@example.org`;
    await openPhotoStepAsGuest(page);
    await page.getByRole("button", { name: "Skip", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    await goHomeByLogo(page);
    const login = await openLoginFromHeader(page);
    await login.locator('input[type="email"]').fill(email);
    await login.getByRole("button", { name: loginCopy.sendMagicLink }).click();
    await expect(
      page.getByRole("dialog", { name: loginCopy.successTitle }),
    ).toBeVisible();

    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1 }),
    ).toBeVisible();
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);
    await expectUniqueIds(page);

    await page.goto("/create/review");
    await markDocument(page);
    await saveAndOpenProfile(page);
  });

  test("Save and exit takes a logged-in person to Profile with their latest answers", async ({
    page,
  }, testInfo) => {
    const email = `leave-${testInfo.project.name}-${Date.now()}@example.org`;
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);
    await confirmLink(page, await readLinkFor(email));
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    // The saved draft rewrites this address; leaving sooner races that rewrite.
    await expect(page).toHaveURL(/\/create\/review$/);

    await page.goto("/create/community-name");
    await expect(page.getByRole("textbox").first()).toHaveValue(DRAFT.title);
    const later = "Oak Street Garden and Orchard";
    await page.getByRole("textbox").first().fill(later);
    await page.getByRole("button", { name: topNav.saveAndExit }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(profileCopy.draftSavedTitle)).toBeVisible();
    await expect(page.getByText(later)).toHaveCount(1);
    await expectOneDraftInAccount(page, later);
    expect(await browserDraftTitle(page)).toBeUndefined();

    await page.reload();
    await expect(page.getByText(later)).toHaveCount(1);
    await expect(page.getByText(profileCopy.draftSavedTitle)).toHaveCount(0);
  });

  test("words typed while Save and exit is still saving are in the draft Profile opens", async ({
    page,
  }, testInfo) => {
    const email = `typing-${testInfo.project.name}-${Date.now()}@example.org`;
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/review$/);

    await page.goto("/create/community-context");
    const field = page.getByRole("textbox").first();
    await expect(field).toHaveValue(DRAFT.communityContext);

    const held: (() => void)[] = [];
    await page.route("**/api/drafts/me", async (route) => {
      if (route.request().method() === "PUT") {
        await new Promise<void>((resolve) => held.push(resolve));
      }
      await route.continue();
    });
    await page.getByRole("button", { name: topNav.saveAndExit }).click();
    await expect.poll(() => held.length).toBe(1);
    const later = "We grow food, and we mend tools on Sundays.";
    await field.fill(later);
    held[0]!();
    await expect.poll(() => held.length).toBe(2);
    await expect(page).toHaveURL(/\/create\/community-context$/);
    held[1]!();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(profileCopy.draftSavedTitle)).toBeVisible();
    expect(await browserDraftTitle(page)).toBeUndefined();
    await page.getByRole("button", { name: /^Continue/ }).click();
    await expect(page).toHaveURL(/\/create\/community-context$/);
    await expect(page.getByRole("textbox").first()).toHaveValue(later);
  });

  test("a picture that fails to upload while Save and exit is still saving keeps the person on its step", async ({
    page,
  }, testInfo) => {
    const email = `picture-${testInfo.project.name}-${Date.now()}@example.org`;
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/review$/);

    await page.goto("/create/community-upload");
    const saveAndExit = page.getByRole("button", { name: topNav.saveAndExit });
    await expect(saveAndExit).toBeVisible();
    const held: (() => void)[] = [];
    await page.route("**/api/drafts/me", async (route) => {
      if (route.request().method() === "PUT" && held.length === 0) {
        await new Promise<void>((resolve) => held.push(resolve));
      }
      await route.continue();
    });
    await page.route("**/api/uploads", (route) => route.abort());
    await saveAndExit.click();
    await expect.poll(() => held.length).toBe(1);
    await page.locator('input[type="file"]').setInputFiles({
      name: "oak.png",
      mimeType: "image/png",
      buffer: Buffer.from(ONE_PIXEL_PNG, "base64"),
    });
    const reason = page
      .getByText(upload.failed)
      .filter({ visible: true })
      .first();
    await expect(reason).toBeVisible();
    const saved = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/drafts/me") &&
        response.request().method() === "PUT",
    );
    held[0]!();
    await saved;

    await expect(saveAndExit).toBeEnabled();
    await expect(reason).toBeVisible();
    await expect(page).toHaveURL(/\/create\/community-upload$/);
    expect(await browserDraftTitle(page)).toBe(DRAFT.title);

    await saveAndExit.click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(profileCopy.draftSavedTitle)).toBeVisible();
  });

  for (const { name, status, opens } of [
    {
      name: "opens the saved community, without passing the first step",
      status: 200,
      opens: "/create/review",
    },
    {
      name: "opens Profile when the draft cannot be loaded, without passing the first step",
      status: 500,
      opens: "/profile",
    },
  ]) {
    test(`the link from Save your progress in a second, empty browser ${name}`, async ({
      page,
      browser,
    }, testInfo) => {
      const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
      const email = `second-browser-${stamp}@example.org`.toLowerCase();
      await openPhotoStepAsGuest(page);
      await sendSaveLink(page, email);
      const link = await readLinkFor(email);

      const context = await browser.newContext({
        extraHTTPHeaders: { "x-forwarded-for": `e2e-empty-${stamp}` },
      });
      try {
        const second = await context.newPage();
        const visited: string[] = [];
        second.on("framenavigated", (frame) => {
          if (frame === second.mainFrame()) {
            visited.push(new URL(frame.url()).pathname);
          }
        });
        let asked = 0;
        await second.route("**/api/drafts/me", async (route) => {
          if (route.request().method() !== "GET") return route.continue();
          asked += 1;
          // Long enough for the empty screen to act before the draft is here.
          await new Promise((resolve) => setTimeout(resolve, 2500));
          if (status !== 200) return route.fulfill({ status, body: "{}" });
          return route.continue();
        });

        await confirmLink(second, link);
        await expect(second).toHaveURL(new RegExp(`${opens}$`), {
          timeout: 15_000,
        });
        if (status === 200) {
          await expect(
            second.getByRole("heading", { name: "Here is your community" }),
          ).toBeVisible();
          await expect(second.getByText(DRAFT.title)).toBeVisible();
          await expectOneDraftInAccount(second);
        }
        expect(asked).toBeGreaterThan(0);
        expect(
          visited.filter((path) => path.startsWith("/create")),
          visited.join(" > "),
        ).toEqual(visited.filter((path) => path === "/create/review"));
        expect(visited).toContain("/create/review");
      } finally {
        await context.close();
      }
    });
  }

  for (const { name, oldFlag } of [
    { name: "its own save link waiting", oldFlag: false },
    { name: "the flag an earlier version stored", oldFlag: true },
  ]) {
    test(`a browser with a different draft and ${name} opens someone else's link and both drafts are kept`, async ({
      browser,
    }, testInfo) => {
      const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
      const other = {
        title: "Mill Lane Tenants Union",
        communityContext: "We rent on the same street.",
      };
      const contexts = await Promise.all(
        ["a", "b"].map((side) =>
          browser.newContext({
            extraHTTPHeaders: { "x-forwarded-for": `e2e-${side}-${stamp}` },
          }),
        ),
      );
      try {
        const [first, second] = await Promise.all(
          contexts.map((context) => context.newPage()),
        );
        const firstEmail = `first-${stamp}@example.org`.toLowerCase();
        const secondEmail = `second-${stamp}@example.org`.toLowerCase();
        await openPhotoStepAsGuest(first);
        await sendSaveLink(first, firstEmail);
        await openPhotoStepAsGuest(second, other);
        await sendSaveLink(second, secondEmail);

        const firstId = await pendingSave(first);
        const secondId = await pendingSave(second);
        expect(firstId).toMatch(/^[0-9a-f-]{36}$/);
        expect(secondId).toMatch(/^[0-9a-f-]{36}$/);
        expect(secondId).not.toBe(firstId);
        if (oldFlag) {
          await second.evaluate(() =>
            window.localStorage.setItem("create-flow-transfer-pending", "1"),
          );
        }

        await confirmLink(second, await readLinkFor(firstEmail));
        await expect(second).toHaveURL(/\/profile$/);
        await expect(second.getByText(DRAFT.title)).toHaveCount(1);
        await expectOneDraftInAccount(second);
        expect(await browserDraftTitle(second)).toBe(other.title);
      } finally {
        await Promise.all(contexts.map((context) => context.close()));
      }
    });
  }

  for (const { name, choice, opens, keeps } of [
    {
      name: "keeps the account's draft",
      choice: draftQuestion.keep,
      opens: /\/profile$/,
      keeps: "account",
    },
    {
      name: "takes the link's draft",
      choice: draftQuestion.loginLink.proceed,
      opens: /\/create\/review$/,
      keeps: "link",
    },
  ]) {
    test(`a link with another draft asks first, then ${name}`, async ({
      page,
      browser,
    }, testInfo) => {
      test.setTimeout(150_000);
      const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
      const email = `two-drafts-${stamp}@example.org`.toLowerCase();
      const other = {
        title: "Mill Lane Tenants Union",
        communityContext: "We rent on the same street.",
      };
      await openPhotoStepAsGuest(page);
      await sendSaveLink(page, email);
      const sentAt = Date.now();
      await confirmLink(page, await readLinkFor(email));
      await expect(page).toHaveURL(/\/create\/review$/);
      await expectOneDraftInAccount(page);

      const context = await browser.newContext({
        extraHTTPHeaders: { "x-forwarded-for": `e2e-other-${stamp}` },
      });
      try {
        const second = await context.newPage();
        await openPhotoStepAsGuest(second, other);
        // One address waits half a minute for its next link.
        await second.waitForTimeout(Math.max(0, sentAt + 31_000 - Date.now()));
        await sendSaveLink(second, email);
        const link = await readLinkFor(email);

        await second.goto(link);
        await second.reload({ waitUntil: "networkidle" });
        const dialog = second.getByRole("dialog", {
          name: draftQuestion.loginLink.title,
        });
        const buttons = dialog.getByRole("button");
        const words = [draftQuestion.keep, draftQuestion.loginLink.proceed];
        await expect(buttons).toHaveCount(words.length);
        for (const [index, word] of words.entries()) {
          const button = buttons.nth(index);
          await expect(button).toHaveAccessibleName(word);
          await expect(button.getByText(word, { exact: true })).toHaveCSS(
            "opacity",
            "1",
          );
          const opening = button.getByText(common.buttons.opening, {
            exact: true,
          });
          await expect(opening).toHaveCSS("opacity", "0");
          await expect(opening).toHaveAttribute("aria-hidden", "true");
        }
        await expect(buttons.first()).toBeFocused();
        for (const width of [320, 390, 639, 640, 1280]) {
          const height = 800;
          await second.setViewportSize({ width, height });
          const fillsScreen = async () => {
            const card = (await dialog.boundingBox())!;
            return card.width === width && card.height === height;
          };
          // The card follows the new window size a moment later.
          await expect
            .poll(fillsScreen, { message: `full screen at ${width}` })
            .toBe(width < 640);
          const card = (await dialog.boundingBox())!;
          for (const button of await buttons.all()) {
            const box = (await button.boundingBox())!;
            expect.soft(box.height).toBeGreaterThanOrEqual(24);
            expect.soft(box.x).toBeGreaterThanOrEqual(card.x);
            expect
              .soft(box.x + box.width)
              .toBeLessThanOrEqual(card.x + card.width);
          }
        }
        await expectOneDraftInAccount(page);

        await dialog.getByRole("button", { name: choice }).click();
        await expect(second).toHaveURL(opens);
        await expectOneDraftInAccount(
          second,
          keeps === "account" ? DRAFT.title : other.title,
        );
        await second.goto(link);
        await expect(
          second.getByRole("heading", { name: "You are already logged in" }),
        ).toBeVisible();
      } finally {
        await context.close();
      }
    });
  }

  test("Keep my draft, pressed after that draft was deleted, brings nothing in until Continue is", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(150_000);
    const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
    const email = `gone-${stamp}@example.org`.toLowerCase();
    const other = {
      title: "Mill Lane Tenants Union",
      communityContext: "We rent on the same street.",
    };
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);
    const sentAt = Date.now();
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/review$/);
    await expectOneDraftInAccount(page);
    const accountDraft = async () =>
      (await (await page.request.get("/api/drafts/me")).json()).draft;

    const context = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": `e2e-other-${stamp}` },
    });
    try {
      const second = await context.newPage();
      await openPhotoStepAsGuest(second, other);
      // One address waits half a minute for its next link.
      await second.waitForTimeout(Math.max(0, sentAt + 31_000 - Date.now()));
      await sendSaveLink(second, email);
      await second.goto(await readLinkFor(email));
      const keep = second.getByRole("button", { name: draftQuestion.keep });
      await expect(keep).toBeVisible();

      await page.evaluate(() => fetch("/api/drafts/me", { method: "DELETE" }));
      expect(await accountDraft()).toBeNull();
      await keep.click();

      await expect(
        second.getByText(draftQuestion.loginLink.gone),
      ).toBeVisible();
      await expect(keep).toBeHidden();
      expect(await accountDraft()).toBeNull();

      await second
        .getByRole("button", { name: "Continue", exact: true })
        .click();
      await expect(second).toHaveURL(/\/create\/review$/);
      await expectOneDraftInAccount(second, other.title);
    } finally {
      await context.close();
    }
  });

  test("the link opens the last step reached in the browser that asked for it, and Here is your community in another", async ({
    page,
    browser,
  }, testInfo) => {
    const stamp = `${testInfo.project.name}-${Date.now()}`;
    const email = `last-step-${stamp}@example.org`;
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);
    await page.goto("/create/communication-methods");
    await expect
      .poll(async () => (await browserDraft(page))?.currentStep)
      .toBe("communication-methods");

    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/communication-methods$/);
    await expectOneDraftInAccount(page);
    expect(await pendingSave(page)).toBeNull();
    await page.reload();
    await expect(page).toHaveURL(/\/create\/communication-methods$/);

    const other = `last-step-other-${stamp}@example.org`;
    const guest = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": `e2e-asks-${stamp}` },
    });
    const elsewhere = await browser.newContext({
      extraHTTPHeaders: { "x-forwarded-for": `e2e-opens-${stamp}` },
    });
    try {
      const asks = await guest.newPage();
      await openPhotoStepAsGuest(asks);
      await sendSaveLink(asks, other);
      await asks.goto("/create/communication-methods");
      const opens = await elsewhere.newPage();
      await confirmLink(opens, await readLinkFor(other));
      await expect(
        opens.getByRole("heading", { name: "Here is your community" }),
      ).toBeVisible();
      await expect(opens).toHaveURL(/\/create\/review$/);
    } finally {
      await guest.close();
      await elsewhere.close();
    }
  });

  test("answers changed after the link was asked for reach the account", async ({
    page,
  }, testInfo) => {
    const email = `later-${testInfo.project.name}-${Date.now()}@example.org`;
    const later = "Oak Street Garden and Orchard";
    await openPhotoStepAsGuest(page);
    await sendSaveLink(page, email);

    await page.goto("/create/community-name");
    const field = page.getByRole("textbox").first();
    await expect(field).toHaveValue(DRAFT.title);
    await field.fill(later);
    await expect.poll(() => browserDraftTitle(page)).toBe(later);

    await confirmLink(page, await readLinkFor(email));
    await expect(
      page.getByRole("heading", { name: "Here is your community" }),
    ).toBeVisible();
    await expect(page).not.toHaveURL(/draftSave|syncDraft/);
    await expectOneDraftInAccount(page, later);
    expect(await pendingSave(page)).toBeNull();
  });

  test.describe("Save and exit when the account holds another draft", () => {
    const other = {
      title: "Mill Lane Tenants Union",
      communityContext: "We rent on the same street.",
    };
    const words = draftQuestion.saveAndExit;
    const question = (on: Page) =>
      on.getByRole("dialog", { name: words.title });
    const saveAndExit = (on: Page) =>
      on.getByRole("button", { name: topNav.saveAndExit });

    /** A guest whose own save link put their draft in a new account. */
    async function startAccount(page: Page, email: string): Promise<void> {
      await openPhotoStepAsGuest(page);
      await sendSaveLink(page, email);
      await confirmLink(page, await readLinkFor(email));
      await expect(page).toHaveURL(/\/create\/review$/);
      await expectOneDraftInAccount(page);
    }

    async function expectBothDraftsKept(second: Page): Promise<void> {
      await expect(question(second)).toBeHidden();
      await expect(saveAndExit(second)).toBeFocused();
      await expectOneDraftInAccount(second);
      expect(await browserDraftTitle(second)).toBe(other.title);
    }

    test("two devices: the second one asks, and so does the first after it", async ({
      page,
      browser,
    }, testInfo) => {
      test.setTimeout(120_000);
      const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
      await startAccount(page, `devices-${stamp}@example.org`.toLowerCase());

      const context = await browser.newContext({
        extraHTTPHeaders: { "x-forwarded-for": `e2e-device-${stamp}` },
        storageState: { cookies: await page.context().cookies(), origins: [] },
      });
      try {
        const second = await context.newPage();
        await second.addInitScript((draft) => {
          if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
          window.sessionStorage.setItem("e2e-draft-seeded", "1");
          window.localStorage.setItem(
            "create-flow-anonymous",
            JSON.stringify(draft),
          );
          window.localStorage.setItem("create-flow-anonymous-rev", "1");
        }, other);
        await second.goto("/create/community-name");
        const name = second.getByRole("textbox").first();
        await expect(name).toHaveValue(other.title);

        await saveAndExit(second).click();
        await expect(question(second)).toContainText(words.description);
        await question(second)
          .getByRole("button", { name: words.keep })
          .click();
        await expectBothDraftsKept(second);
        await expect(second).toHaveURL(/\/create\/community-name$/);
        await second.reload();
        await expect(name).toHaveValue(other.title);
        await second.goto("/profile");
        await expect(second.getByText(DRAFT.title)).toHaveCount(1);
        await expect(second.getByText(other.title)).toHaveCount(1);
        const inBrowser = second.getByText(profileCopy.draftInBrowserBadge);
        await expect(inBrowser).toHaveCount(1);

        await second.goto("/create/community-name");
        await expect(name).toHaveValue(other.title);
        await saveAndExit(second).click();
        await question(second)
          .getByRole("button", { name: words.proceed })
          .click();
        await expect(second).toHaveURL(/\/profile$/);
        await expect(second.getByText(other.title)).toHaveCount(1);
        await expect(inBrowser).toHaveCount(0);
        await expectOneDraftInAccount(second, other.title);

        // The same draft again, on the device that saved it.
        await second.getByRole("button", { name: /^Continue/ }).click();
        await expect(name).toHaveValue(other.title);
        await saveAndExit(second).click();
        await expect(second).toHaveURL(/\/profile$/);
        await expectOneDraftInAccount(second, other.title);

        // The first device never saw that save.
        await saveAndExit(page).click();
        await expect(question(page)).toBeVisible();
        await question(page).getByRole("button", { name: "Close" }).click();
        await expect(question(page)).toBeHidden();
        await expectOneDraftInAccount(page, other.title);
        expect(await browserDraftTitle(page)).toBe(DRAFT.title);
      } finally {
        await context.close();
      }
    });

    test("a draft started before login asks after it, by keyboard at 390 and 1280", async ({
      page,
      browser,
      browserName,
    }, testInfo) => {
      test.setTimeout(150_000);
      const stamp = `${testInfo.project.name}-${testInfo.testId}-${Date.now()}`;
      const email = `before-login-${stamp}@example.org`.toLowerCase();
      await startAccount(page, email);
      const sentAt = Date.now();

      const context = await browser.newContext({
        extraHTTPHeaders: { "x-forwarded-for": `e2e-guest-${stamp}` },
      });
      try {
        const guest = await context.newPage();
        await openPhotoStepAsGuest(guest, other);
        await goHomeByLogo(guest);
        const login = await openLoginFromHeader(guest);
        await login.locator('input[type="email"]').fill(email);
        // Only a save link may follow after half a minute. A login waits a whole one.
        await guest.waitForTimeout(Math.max(0, sentAt + 61_000 - Date.now()));
        await login
          .getByRole("button", { name: loginCopy.sendMagicLink })
          .click();
        await expect(
          guest.getByRole("dialog", { name: loginCopy.successTitle }),
        ).toBeVisible();
        await confirmLink(guest, await readLinkFor(email));
        await expect(guest).toHaveURL(/\/profile$/);
        await expect(guest.getByText(DRAFT.title)).toHaveCount(1);

        await guest.goto("/create/community-name");
        await expect(guest.getByRole("textbox").first()).toHaveValue(
          other.title,
        );
        const keep = question(guest).getByRole("button", { name: words.keep });
        const proceed = question(guest).getByRole("button", {
          name: words.proceed,
        });
        for (const width of [390, 1280]) {
          const height = 800;
          await guest.setViewportSize({ width, height });
          await saveAndExit(guest).press("Enter");
          await expect(question(guest)).toBeVisible();
          const cardWidth = async () =>
            (await question(guest).boundingBox())!.width;
          await expect.poll(cardWidth).toBe(width === 390 ? 390 : 560);
          await guest.keyboard.press("Escape");
          await expectBothDraftsKept(guest);

          await saveAndExit(guest).press("Enter");
          await keep.focus();
          // Safari tabs past buttons unless a system setting is on.
          if (browserName !== "webkit") {
            await guest.keyboard.press("Tab");
            await expect(proceed).toBeFocused();
            await guest.keyboard.press("Shift+Tab");
            await expect(keep).toBeFocused();
          }
          await guest.keyboard.press("Enter");
          await expectBothDraftsKept(guest);
        }

        await saveAndExit(guest).press("Enter");
        await proceed.press("Enter");
        await expect(guest).toHaveURL(/\/profile$/);
        await expectOneDraftInAccount(guest, other.title);
        expect(await browserDraftTitle(guest)).toBeUndefined();
      } finally {
        await context.close();
      }
    });
  });
});
