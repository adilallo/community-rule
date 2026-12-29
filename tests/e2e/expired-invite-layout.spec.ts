import { test, expect, type Locator, type Page } from "@playwright/test";

const parts = (page: Page) => ({
  logo: page.getByRole("link", { name: "CommunityRule" }),
  heading: page.getByRole("heading", { level: 1 }),
  field: page.getByRole("textbox"),
  button: page.getByRole("button", { name: "Send a new link" }),
  note: page.locator("form > p"),
  home: page.getByRole("link", { name: "Back to home" }),
});

const box = async (part: Locator) => (await part.boundingBox())!;

test.beforeEach(async ({ page }) => {
  await page.goto("/invite/expired", { waitUntil: "networkidle" });
});

test("the expired invitation page is drawn at 390 by 844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { heading, field, button, note, home } = parts(page);

  const words = await box(heading);
  const disc = await box(heading.locator("xpath=../preceding-sibling::*[1]"));
  expect.soft(disc).toEqual({ x: 20, y: 110, width: 56, height: 56 });
  expect.soft(words.y).toBeCloseTo(198, 0);
  await expect.soft(heading).toHaveCSS("font-size", "28px");
  expect.soft(words.height).toBeCloseTo(36, 0);
  await expect.soft(home).toHaveCSS("font-size", "14px");

  const input = await box(field);
  const send = await box(button);
  expect.soft(input.x).toBeCloseTo(20, 0);
  expect.soft(input.width).toBeCloseTo(350, 0);
  expect.soft(send.y - (input.y + input.height)).toBeCloseTo(16, 0);
  expect.soft(send.x).toBeCloseTo(20, 0);
  expect.soft(send.width).toBeCloseTo(350, 0);
  expect.soft(send.height).toBeCloseTo(44, 0);
  expect.soft((await box(note)).y).toBeGreaterThan(send.y + send.height);

  const link = await box(home);
  expect.soft(link.x + link.width / 2).toBeCloseTo(195, 0);
  expect.soft(link.y + link.height).toBeLessThanOrEqual(844);
});

test("the expired invitation page has its larger title at 1280", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { heading, home } = parts(page);
  await expect.soft(heading).toHaveCSS("font-size", "36px");
  await expect.soft(heading).toHaveCSS("line-height", "44px");
  await expect
    .soft(page.getByText("Email address", { exact: true }))
    .toHaveCSS("font-weight", "500");
  await expect.soft(home).toHaveCSS("font-size", "14px");
});

test("everything on the expired invitation page can be reached in a short window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 300 });
  for (const part of Object.values(parts(page))) {
    await part.scrollIntoViewIfNeeded();
    await expect(part).toBeInViewport({ ratio: 1 });
  }
});
