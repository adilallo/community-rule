import { test, expect } from "@playwright/test";

const DRAFT_KEY = "create-flow-anonymous";
const draft = {
  title: "Orchard Lane Kitchen",
  communityContext: "We cook every Sunday and share the meals.",
  communityLocation: "Leeds",
};
const steps = [
  {
    path: "/create/community-name",
    fields: [{ label: "Community name", key: "title" }],
  },
  {
    path: "/create/community-context",
    fields: [
      { label: "Community description", key: "communityContext" },
      { label: "Where is your community based?", key: "communityLocation" },
    ],
  },
] as const;

test.describe("text steps with a saved draft", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => {
        if (window.localStorage.getItem(key) === null) {
          window.localStorage.setItem(key, value);
        }
      },
      [DRAFT_KEY, JSON.stringify(draft)] as const,
    );
  });

  for (const { path, fields } of steps) {
    test(`${path} shows the saved words`, async ({ page }) => {
      await page.goto(path);
      for (const { label, key } of fields) {
        await expect(page.getByRole("textbox", { name: label })).toHaveValue(
          draft[key],
        );
      }
    });

    for (const { label, key } of fields) {
      test(`${path} keeps words typed in "${label}" before the draft is read`, async ({
        page,
      }) => {
        let answerSession = () => {};
        const held = new Promise<void>((resolve) => {
          answerSession = resolve;
        });
        // The draft is read once the session is known.
        await page.route("**/api/auth/session", async (route) => {
          await held;
          await route.continue();
        });
        const asked = page.waitForRequest("**/api/auth/session");
        await page.goto(path);
        await asked;
        const input = page.getByRole("textbox", { name: label });
        await expect(input).toHaveValue("");
        await input.click();
        await input.pressSequentially("River ");
        answerSession();

        await expect
          .poll(() =>
            page.evaluate(
              (k) => JSON.parse(window.localStorage.getItem(k) ?? "{}"),
              DRAFT_KEY,
            ),
          )
          .toMatchObject({ ...draft, [key]: "River " });
        await expect(input).toHaveValue("River ");
      });
    }
  }
});
