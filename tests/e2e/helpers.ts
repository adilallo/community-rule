import { readFileSync } from "node:fs";
import { expect, Locator, Page, Route } from "@playwright/test";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

async function stubMutating(route: Route): Promise<void> {
  if (MUTATING.has(route.request().method())) {
    await route.fulfill({ status: 204, body: "" });
    return;
  }
  await route.continue();
}

/** Staging runs must not email inboxes or mutate live Rules. */
export async function stubDestructiveApis(page: Page): Promise<void> {
  await page.route("**/api/workshop-signup", stubMutating);
  await page.route("**/api/organizer-inquiry", stubMutating);
  await page.route("**/api/auth/magic-link/request", stubMutating);
  await page.route("**/api/rules**", stubMutating);
}

export async function findVisibleButton(
  page: Page,
  text: string,
): Promise<Locator> {
  const buttons = page.locator(`button:has-text("${text}")`);
  const buttonCount = await buttons.count();

  for (let i = 0; i < buttonCount; i++) {
    const button = buttons.nth(i);
    if (await button.isVisible()) {
      return button;
    }
  }

  throw new Error(`No visible button with text "${text}" found`);
}

export async function findVisibleElement(
  page: Page,
  selector: string,
): Promise<Locator> {
  const elements = page.locator(selector);
  const elementCount = await elements.count();

  for (let i = 0; i < elementCount; i++) {
    const element = elements.nth(i);
    if (await element.isVisible()) {
      return element;
    }
  }

  throw new Error(`No visible element with selector "${selector}" found`);
}

/** Back on an open dialog. Its history entry comes back a frame after a step back. */
export async function goBackInDialog(page: Page) {
  await page.waitForFunction(() => window.history.state?.createFlowDialog);
  await page.goBack();
}

/** The server log of a local run with no mail server, where the links are written. */
export const serverLog = process.env.E2E_SERVER_LOG?.trim() ?? "";

/** Never put the result in a test title or an assertion message: it logs a person in. */
export async function readLinkFor(email: string): Promise<string> {
  let link = "";
  await expect
    .poll(() => {
      const line = readFileSync(serverLog, "utf8")
        .split("\n")
        .filter((entry) => entry.includes(` for ${email}: `))
        .at(-1);
      link = line?.split(`${email}: `)[1]?.trim() ?? "";
      return link.length > 0;
    })
    .toBe(true);
  return link;
}

export async function confirmLink(page: Page, link: string): Promise<void> {
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Open this login link" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
