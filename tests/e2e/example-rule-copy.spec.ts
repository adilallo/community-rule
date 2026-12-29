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
      name: "Invite your members when it is ready",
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

for (const [width, height] of [
  [1280, 800],
  [640, 900],
  [390, 844],
]) {
  test(`the logo field in Make a copy keeps its sizes at ${width}, and its logo goes along`, async ({
    page,
  }) => {
    // A dialog that is still moving in has no fixed place to measure.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await stubDestructiveApis(page);
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({ json: { user: { id: "u1", email: "ada@example.org" } } }),
    );
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const url = `/api/uploads/${id}`;
    await page.route("**/api/uploads", (route) =>
      route.fulfill({
        json: { url, id, mimeType: "image/png", byteLength: 3 },
      }),
    );
    await page.route(`**${url}`, (route) =>
      route.fulfill({ path: "public/assets/marketing/avatar-1.png" }),
    );
    await page.route("**/api/use-cases/*/duplicate", (route) =>
      route.fulfill({ status: 500, json: {} }),
    );
    await page.setViewportSize({ width, height });
    await page.goto("/use-cases/mutual-aid-colorado/rule", {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: /^Make a copy/ }).click();
    const dialog = page.getByRole("dialog");
    const field = dialog.getByRole("group", { name: "Add a logo" });
    const button = field.getByRole("button").first();
    const line = field.getByText(
      "Optional. A simple logo or graphic works best.",
    );
    const expectButtonSize = async () => {
      const size = (await button.boundingBox())!;
      expect(size.width).toBeCloseTo(108, 2);
      expect(size.height).toBeCloseTo(38, 2);
    };
    await expectButtonSize();
    await expect(button).toHaveCSS("font-size", "14px");
    const buttonBox = (await button.boundingBox())!;
    const lineBox = (await line.boundingBox())!;
    if (width >= 640) {
      expect(lineBox.x).toBeGreaterThan(buttonBox.x + buttonBox.width);
    } else {
      // The picture fills the row. The button in its middle is 2 px shorter.
      const row = (await field.locator(":scope > div").first().boundingBox())!;
      expect(row.height).toBeCloseTo(40, 2);
      expect(lineBox.y - row.y - row.height).toBeCloseTo(8, 0);
    }

    await dialog
      .locator('input[type="file"]')
      .setInputFiles("public/assets/marketing/avatar-1.png");
    const remove = field.getByRole("button", { name: "Remove" });
    await expect(remove).toBeVisible();
    const picture = (await field.getByRole("img").first().boundingBox())!;
    expect(picture.width).toBeCloseTo(40, 2);
    expect(picture.height).toBeCloseTo(40, 2);
    await expectButtonSize();
    await expect(line).toBeVisible({ visible: width < 640 });

    await dialog
      .getByLabel("What is your community called?")
      .fill("Cedar Tenants");
    const asked = page.waitForRequest("**/duplicate");
    await page.keyboard.press("Enter");
    expect((await asked).postDataJSON()).toEqual({
      title: "Cedar Tenants",
      communityAvatarUrl: url,
    });
  });
}

test("a login that ended asks for nothing once the browser went Back", async ({
  page,
}) => {
  await stubDestructiveApis(page);
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "ada@example.org" } } }),
  );
  let answer = () => {};
  const held = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route("**/api/use-cases/*/duplicate", async (route) => {
    await held;
    await route.fulfill({ status: 401, json: {} });
  });
  await page.goto("/use-cases/mutual-aid-colorado");
  // A press before the page works would load the Rule anew, and Back with it.
  await page.waitForLoadState("networkidle");
  await page
    .locator('a[href="/use-cases/mutual-aid-colorado/rule"]')
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL("**/rule");
  await page.getByRole("button", { name: /^Make a copy/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("What is your community called?")
    .fill("Cedar Tenants");
  const asked = page.waitForRequest("**/duplicate");
  await page.keyboard.press("Enter");
  await asked;
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/mutual-aid-colorado$/);
  const ended = page.waitForResponse("**/duplicate");
  answer();
  await (await ended).finished();
  await page.waitForTimeout(500);
  await expect(dialog).toHaveCount(0);
});
