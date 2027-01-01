import { expect, test, type Locator, type Page } from "@playwright/test";
import ask from "../../messages/en/modals/askOrganizerInquiry.json";
import login from "../../messages/en/pages/login.json";

/**
 * Only a real browser keeps Enter from sending a form whose button is off, and
 * only there can a page drawn by the server leave the button behind its field.
 */
const forms: {
  name: string;
  send: string;
  error: string;
  open: (_page: Page) => Promise<unknown>;
}[] = [
  {
    name: "Log in",
    send: login.sendMagicLink,
    error: login.errors.emailMissingAt,
    open: (page) => page.goto("/login", { waitUntil: "networkidle" }),
  },
  {
    name: "Log in after an expired link",
    send: login.sendNewLink,
    error: login.errors.emailMissingAt,
    open: (page) =>
      page.goto("/login?error=expired_link", { waitUntil: "networkidle" }),
  },
  {
    name: "Save your progress?",
    send: login.sendMagicLink,
    error: login.errors.emailMissingAt,
    open: async (page) => {
      await page.addInitScript(() =>
        localStorage.setItem(
          "create-flow-anonymous",
          JSON.stringify({ title: "Fern Street Garden" }),
        ),
      );
      await page.goto("/create/review", { waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: "Save and exit", exact: true })
        .click();
    },
  },
  {
    name: "Ask an organizer",
    send: ask.submitButton,
    error: ask.emailMissingAt,
    open: async (page) => {
      await page.goto("/about", { waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: /^Ask an organizer/ })
        .last()
        .click();
    },
  },
];

/** Every request a form could send. */
async function requests(page: Page) {
  const sent: string[] = [];
  for (const path of ["auth/magic-link/request", "organizer-inquiry"]) {
    await page.route(`**/api/${path}`, async (route) => {
      sent.push(path);
      await route.fulfill({ json: { ok: true } });
    });
  }
  return sent;
}

async function clear(field: Locator) {
  await field.press("ControlOrMeta+a");
  await field.press("Backspace");
}

for (const { name, send, error, open } of forms) {
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ]) {
    test(`${name} sends nothing without text at ${width}`, async ({ page }) => {
      const sent = await requests(page);
      await page.setViewportSize({ width, height });
      await open(page);
      const dialog = page.getByRole("dialog");
      const button = dialog.getByRole("button", { name: send, exact: true });
      const field = dialog.getByRole("textbox", { name: "Email address" });
      const wrong = dialog.locator('[aria-invalid="true"]');

      await expect(button).toBeDisabled();
      await field.press("Enter");
      await expect(wrong).toHaveCount(0);

      await field.pressSequentially("ana");
      await expect(button).toBeEnabled();
      await field.press("Enter");
      await expect(dialog.getByText(error)).toBeVisible();

      await clear(field);
      await expect(button).toBeDisabled();
      await expect(field).toBeFocused();
      await field.press("Enter");
      await expect(wrong).toHaveCount(name === "Ask an organizer" ? 1 : 0);
      expect(sent).toEqual([]);
    });
  }
}

test("a question alone turns Send question on and asks for the address", async ({
  page,
}) => {
  const sent = await requests(page);
  await forms[3].open(page);
  const dialog = page.getByRole("dialog");
  const button = dialog.getByRole("button", { name: ask.submitButton });
  const question = dialog.getByRole("textbox", { name: ask.questionLabel });
  await question.pressSequentially("How do we begin with six people?");
  await expect(button).toBeEnabled();
  await button.click();
  await expect(dialog.getByText(ask.emailMissing)).toBeVisible();
  expect(sent).toEqual([]);

  await dialog
    .getByRole("textbox", { name: ask.emailLabel })
    .fill("ana@example.org");
  await button.click();
  await expect(
    dialog.getByRole("heading", { name: ask.successTitle }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: ask.closeAfterSuccess }).last(),
  ).toBeEnabled();
  expect(sent).toHaveLength(1);
});

test("the last address used in this tab turns Send login link on", async ({
  page,
}) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("communityrule.last-login-email", "ana@example.org"),
  );
  await forms[0].open(page);
  await expect(page.getByRole("textbox")).toHaveValue("ana@example.org");
  await expect(
    page.getByRole("button", { name: login.sendMagicLink }),
  ).toBeEnabled();
});

for (const event of ["input", "change"]) {
  test(`an address the browser fills in turns Send login link on, with only ${event}`, async ({
    page,
  }) => {
    await forms[0].open(page);
    await page.getByRole("textbox").evaluate((element, type) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(element, "ana@example.org");
      element.dispatchEvent(new Event(type, { bubbles: true }));
    }, event);
    await expect(
      page.getByRole("button", { name: login.sendMagicLink }),
    ).toBeEnabled();
  });
}
