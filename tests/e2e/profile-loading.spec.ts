import { expect, test, type Locator, type Page } from "@playwright/test";

const at = "2026-12-01T10:00:00.000Z";
const TITLE = "Oak Street Garden";
const replies = {
  "auth/session": { user: { id: "u1", email: "ana@example.org" } },
  "rules/me": {
    rules: [
      {
        id: "r1",
        title: TITLE,
        summary: "We grow food on a shared lot.",
        createdAt: at,
        updatedAt: at,
        role: "owner",
        logoUrl: null,
        surfaceColor: null,
        hasInvitedPeople: false,
      },
    ],
  },
  "drafts/me": { draft: null },
};

/** Opens Profile with every answer held back until `answer` is called. */
async function openWaitingProfile(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  for (const [path, body] of Object.entries(replies)) {
    await page.route(`**/api/${path}`, async (route) => {
      await answered;
      await route.fulfill({ json: body });
    });
  }
  await page.goto("/profile");
  await expect(page.getByTestId("profile-shapes")).toHaveCount(5);
  // The header arrives after the page and pushes it down.
  await expect(page.getByRole("banner")).toBeVisible();
  return answer;
}

const tops = (found: Locator) =>
  found.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));

test.describe("Profile while it loads", () => {
  for (const width of [390, 768, 1024, 1280]) {
    test(`puts the page where its shapes were at ${width}`, async ({
      page,
    }) => {
      const answer = await openWaitingProfile(page, width);
      await expect(page.getByText("Loading your Profile")).toHaveCSS(
        "position",
        "absolute",
      );
      const before = await tops(page.getByTestId("profile-shapes"));

      answer();
      await expect(page.getByRole("link", { name: TITLE })).toBeVisible();
      await expect(page.getByTestId("profile-shapes")).toHaveCount(0);
      const [rules, options] = await tops(
        page.getByRole("heading", { level: 2, name: /^Your / }),
      );
      const [card] = await tops(page.getByRole("article"));

      const [, rulesShape, cardShape, optionsShape] = before;
      expect(Math.abs(rules - rulesShape)).toBeLessThanOrEqual(2);
      expect(Math.abs(card - cardShape)).toBeLessThanOrEqual(2);
      expect(Math.abs(options - optionsShape)).toBeLessThanOrEqual(2);
    });
  }

  test("holds the shapes still when the reader asks for less motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWaitingProfile(page, 390);
    const moving = await page.getByTestId("profile-shapes").evaluateAll(
      (shapes) =>
        shapes.flatMap((shape) =>
          shape
            .getAnimations({ subtree: true })
            // The shapes still wait to appear, with a fade that takes no time.
            .filter(
              (one) =>
                one instanceof CSSAnimation &&
                Number(one.effect?.getComputedTiming().duration) > 0,
            ),
        ).length,
    );
    expect(moving).toBe(0);
  });
});
