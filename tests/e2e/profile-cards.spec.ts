import { expect, test, type Page } from "@playwright/test";

const at = "2026-12-01T10:00:00.000Z";
const rule = (id: string, title: string, role: string) => ({
  id,
  title,
  summary: "We grow food on a shared lot.",
  createdAt: at,
  updatedAt: at,
  role,
  logoUrl: null,
  surfaceColor: null,
});
const OWNED = "Oak Street Garden";
const INVITED = "Hawthorn Row Seed Library";
const DRAFT = "Mill Lane Tenants";

async function openProfile(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const replies: Record<string, unknown> = {
    "auth/session": { user: { id: "u1", email: "ana@example.org" } },
    "rules/me": {
      rules: [rule("r1", OWNED, "owner"), rule("r2", INVITED, "stakeholder")],
    },
    "drafts/me": { draft: { payload: { title: DRAFT }, updatedAt: at } },
  };
  for (const [path, body] of Object.entries(replies)) {
    await page.route(`**/api/${path}`, (route) =>
      route.fulfill({ json: body }),
    );
  }
  await page.goto("/profile");
  await expect(page.getByRole("link", { name: OWNED })).toBeVisible();
}

const cardOf = (page: Page, title: string) =>
  page.getByRole("article").filter({ hasText: title });

test.describe("Profile cards", () => {
  for (const width of [320, 390, 1024, 1440]) {
    test(`gives every control its own 24px of height at ${width}`, async ({
      page,
    }) => {
      await openProfile(page, width);
      for (const [title, controls] of [
        [DRAFT, 3],
        [OWNED, 4],
        [INVITED, 1],
      ] as const) {
        const boxes = await cardOf(page, title)
          .locator("a, button")
          .evaluateAll((els) =>
            els.map((el) => {
              const { left, right, top, bottom } = el.getBoundingClientRect();
              return { left, right, top, bottom };
            }),
          );
        expect(boxes).toHaveLength(controls);
        boxes.forEach((a, i) => {
          expect(a.bottom - a.top).toBeGreaterThanOrEqual(24);
          for (const b of boxes.slice(i + 1)) {
            const apart =
              a.right <= b.left + 0.5 ||
              b.right <= a.left + 0.5 ||
              a.bottom <= b.top + 0.5 ||
              b.bottom <= a.top + 0.5;
            expect(apart).toBe(true);
          }
        });
      }
    });
  }

  test("opens a Rule from its name and from nowhere else", async ({ page }) => {
    await openProfile(page, 1440);
    for (const title of [DRAFT, OWNED, INVITED]) {
      const card = cardOf(page, title);
      const box = (await card.boundingBox())!;
      const control = (await card.getByText(title).boundingBox())!;
      // The logo, the space beside the name, and the card's bottom edge.
      for (const [x, y] of [
        [60, 60],
        [box.width - 40, control.y - box.y + control.height / 2],
        [box.width / 2, box.height - 4],
      ]) {
        await page.mouse.click(box.x + x, box.y + y);
      }
    }
    await expect(page).toHaveURL(/\/profile$/);

    // The server has no such Rule and moves on to `/rules/r1` at once, so a
    // check after the press can come too late.
    const opened = page.waitForURL(/\/create\/completed\?ruleId=r1/, {
      waitUntil: "commit",
    });
    await page.getByRole("link", { name: OWNED }).focus();
    await page.keyboard.press("Enter");
    await opened;
  });
});
