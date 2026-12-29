import { expect, test, type Page } from "@playwright/test";
import cardDialog from "../../messages/en/create/customRule/cardDialog.json";
import communication from "../../messages/en/create/customRule/communication.json";
import topNav from "../../messages/en/create/topNav.json";
import loginCopy from "../../messages/en/pages/login.json";
import profile from "../../messages/en/pages/profile.json";
import { confirmLink, readLinkFor, serverLog } from "./helpers";

/**
 * Words kept on a card stay in this browser while their draft goes on in an
 * account. Every test logs invented people in by email, so it needs a throwaway
 * local server.
 */
test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

const GARDEN = "Fern Street Garden";
const TENANTS = "Mill Lane Tenants";
const PART = communication.sectionHeadings.logisticsAdmin;

const draftNamed = (title: string) => ({
  title,
  communityContext: "We grow food together.",
  currentStep: "final-review",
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
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

/** Hydration runs in effects, so let the page settle before pressing. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

async function logIn(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').first().fill(email);
  await button(page, loginCopy.sendMagicLink).click();
  await confirmLink(page, await readLinkFor(email));
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);
}

/** On Profile, which writes no draft of its own over this one. */
async function reviewNewDraft(page: Page, title: string) {
  await page.evaluate(
    (draft) => localStorage.setItem("create-flow-anonymous", draft),
    JSON.stringify(draftNamed(title)),
  );
  await page.goto("/create/final-review", { waitUntil: "networkidle" });
  await settle(page);
  await expect(button(page, `Edit ${title}`)).toBeVisible();
}

async function openSignal(page: Page) {
  await page
    .locator("[data-create-flow-main]")
    .getByRole("button", { name: "Signal", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

async function closeAndKeep(page: Page) {
  await page.keyboard.press("Escape");
  await button(page, cardDialog.leave.keep).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** Closes the card with words on it that are not in the draft. */
async function keepOnSignal(page: Page, words: string) {
  const dialog = await openSignal(page);
  await expect(dialog).toContainText("Post here.");
  await dialog.getByRole("button", { name: PART }).click();
  await dialog.getByRole("textbox").fill(words);
  await dialog.getByRole("button", { name: /^(Done|Save)$/ }).click();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await closeAndKeep(page);
}

async function saveAndExit(page: Page) {
  await button(page, topNav.saveAndExit).click();
  await expect(page).toHaveURL(/\/profile/);
  await settle(page);
}

async function continueGarden(page: Page) {
  await button(
    page,
    profile.continueDraftNamed.replace("{{title}}", GARDEN),
  ).click();
}

let stamp = "";
test.beforeEach(async ({ context }, testInfo) => {
  stamp = `${testInfo.project.name}-${testInfo.line}-${Date.now()}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
});
const emailOf = (name: string) => `${name}-${stamp}@example.org`.toLowerCase();

test("the next person on this browser neither sees nor deletes them", async ({
  page,
  context,
}) => {
  await logIn(page, emailOf("maya"));
  await reviewNewDraft(page, GARDEN);
  await keepOnSignal(page, "Ask Ana first.");
  await saveAndExit(page);
  const login = await context.cookies();
  await context.clearCookies();

  await logIn(page, emailOf("ben"));
  await reviewNewDraft(page, TENANTS);
  // Sees the draft's own words on the card before it writes.
  await keepOnSignal(page, "Ring the bell.");
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await settle(page);
  await button(page, "Finish without inviting").click();
  await page.waitForURL(/\/create\/completed/);
  await settle(page);

  await context.clearCookies();
  await context.addCookies(login);
  await page.goto("/profile", { waitUntil: "networkidle" });
  await continueGarden(page);
  await page.waitForURL("**/create/final-review**");
  await settle(page);
  await expect(await openSignal(page)).toContainText("Ask Ana first.");
});

test("a second draft in this browser has none of them, and Continue brings only them back", async ({
  page,
}) => {
  await logIn(page, emailOf("maya"));
  await reviewNewDraft(page, GARDEN);
  await keepOnSignal(page, "Ask Ana first.");
  await saveAndExit(page);

  await reviewNewDraft(page, TENANTS);
  await keepOnSignal(page, "Ring the bell.");
  await page.goto("/profile", { waitUntil: "networkidle" });
  await settle(page);
  await continueGarden(page);
  await page
    .getByRole("dialog", { name: profile.replaceDraft.title })
    .getByRole("button", { name: profile.replaceDraft.proceed })
    .click();
  await page.waitForURL("**/create/final-review**");
  await settle(page);
  await expect(button(page, `Edit ${GARDEN}`)).toBeVisible();
  const dialog = await openSignal(page);
  await expect(dialog).toContainText("Ask Ana first.");
  await expect(dialog).not.toContainText("Ring the bell.");
});
