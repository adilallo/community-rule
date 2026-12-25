import { test, expect } from "@playwright/test";
import messages from "../../messages/en/pages/useCasesCompletedRules.json";
import { stubDestructiveApis } from "./helpers";

const RULE = messages.mutualAidColorado;

for (const [width, height] of [
  [1280, 800],
  [390, 844],
]) {
  test(`an example Rule is copied under a typed name at ${width}`, async ({
    page,
  }) => {
    await stubDestructiveApis(page);
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({
        json: { user: { id: "u1", email: "ada@example.org" } },
      }),
    );
    const names: string[] = [];
    await page.route("**/api/use-cases/*/duplicate", (route) => {
      const { title } = route.request().postDataJSON() as { title: string };
      names.push(title);
      return route.fulfill({
        json: {
          rule: {
            id: "11111111-2222-4333-8444-555555555555",
            title,
            summary: null,
            document: RULE.document,
            copiedFromTitle: RULE.title,
            copiedNameHit: null,
          },
        },
      });
    });
    await page.setViewportSize({ width, height });
    await page.goto("/use-cases/mutual-aid-colorado/rule");

    const open = page.getByRole("button", { name: /^Make a copy/ });
    const dialog = page.getByRole("dialog");
    await expect(async () => {
      await open.focus();
      await page.keyboard.press("Enter");
      await expect(dialog).toBeVisible({ timeout: 2000 });
    }).toPass();
    await expect(dialog.getByText("Comes with your copy")).toBeVisible();
    await expect(dialog.getByText(`Stays with ${RULE.title}`)).toBeVisible();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    expect(names).toEqual([]);

    await open.focus();
    await page.keyboard.press("Enter");
    await dialog
      .getByLabel("What is your community called?")
      .fill("Cedar Tenants");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/create\/completed$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Cedar Tenants" }),
    ).toBeVisible();
    await expect(page.getByText("Your copy is ready")).toBeVisible();
    await expect(page.getByText(RULE.summary)).toHaveCount(0);
    expect(names).toEqual(["Cedar Tenants"]);

    // Beside the Rule on a wide window, after it on a phone. Never both.
    const wide = width >= 1024;
    const facts = page.getByText("Only you for now").filter({ visible: true });
    await expect(facts).toHaveCount(1);
    const card = page.getByRole("heading", {
      name: "Invite your members when it reads right",
    });
    if (wide) await expect(card).toBeInViewport();
    else await expect(card).toBeHidden();
    const factsTop = (await facts.boundingBox())!.y;
    const ruleTop = (await page
      .getByText(RULE.document.sections[0]!.categoryName, { exact: true })
      .filter({ visible: true })
      .first()
      .boundingBox())!.y;
    const ready = page.getByRole("heading", {
      name: "Ready for your members?",
    });
    const readyTop = (await ready.boundingBox())!.y;
    expect(readyTop).toBeGreaterThan(ruleTop);
    if (wide) expect(factsTop).toBeLessThan(800);
    else {
      expect(factsTop).toBeGreaterThan(ruleTop);
      expect(readyTop).toBeGreaterThan(factsTop);
    }
  });
}
