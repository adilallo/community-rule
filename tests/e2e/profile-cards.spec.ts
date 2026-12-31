import { expect, test, type Page } from "@playwright/test";

const at = "2026-12-01T10:00:00.000Z";
const SUMMARY = "We grow food on a shared lot.";
const rule = (id: string, title: string, role: string) => ({
  id,
  title,
  summary: SUMMARY,
  createdAt: at,
  updatedAt: at,
  role,
  logoUrl: null,
  surfaceColor: null,
});
const OWNED = "Oak Street Garden";
const INVITED = "Hawthorn Row Seed Library";
const DRAFT = "Mill Lane Tenants";

async function openProfile(
  page: Page,
  width: number,
  draft: object | null = {},
) {
  await page.setViewportSize({ width, height: 900 });
  const replies: Record<string, unknown> = {
    "auth/session": { user: { id: "u1", email: "ana@example.org" } },
    "rules/me": {
      rules: [rule("r1", OWNED, "owner"), rule("r2", INVITED, "stakeholder")],
    },
    "drafts/me": {
      draft: draft && {
        payload: { title: DRAFT, ...draft },
        updatedAt: at,
      },
    },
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
  for (const width of [320, 360, 390, 440, 1024, 1440]) {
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

  for (const [width, apart, oneRow] of [
    [320, 10, false],
    [360, 10, false],
    [390, 10, true],
    [440, 10, true],
    [1280, 32, true],
  ] as const) {
    test(`keeps the links ${apart} apart and uncut at ${width}`, async ({
      page,
    }) => {
      await openProfile(page, width);
      const card = cardOf(page, OWNED);
      const edge = (await card.boundingBox())!;
      const tag = (await card
        .getByText("Finished", { exact: true })
        .boundingBox())!;
      const links = await card.getByRole("button").evaluateAll((els) =>
        els.map((el) => {
          const words = document.createRange();
          words.selectNodeContents(el);
          const { left, right, top, bottom } = words.getBoundingClientRect();
          return { left, right, middle: (top + bottom) / 2 };
        }),
      );
      expect(links).toHaveLength(3);
      links.forEach((link, i) => {
        expect(link.left).toBeGreaterThanOrEqual(edge.x + 16 - 0.5);
        expect(link.right).toBeLessThanOrEqual(edge.x + edge.width - 16 + 0.5);
        const next = links[i + 1];
        if (next && Math.abs(next.middle - link.middle) < 1)
          expect(next.left - link.right).toBeCloseTo(apart, 0);
        if (oneRow)
          expect(
            Math.abs(link.middle - (tag.y + tag.height / 2)),
          ).toBeLessThanOrEqual(1.5);
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }

  for (const [width, text, line, above] of [
    [390, "14px", "20px", 16],
    [768, "16px", "24px", 24],
    [1280, "16px", "24px", 24],
  ] as const) {
    test(`shares one set of text sizes at ${width}`, async ({ page }) => {
      await openProfile(page, width);
      for (const title of [DRAFT, OWNED, INVITED]) {
        const name = cardOf(page, title).getByText(title, { exact: true });
        await expect(name).toHaveCSS("font-size", "20px");
        await expect(name).toHaveCSS("line-height", "28px");
      }
      for (const title of [OWNED, INVITED]) {
        const words = cardOf(page, title).getByText(SUMMARY, { exact: true });
        await expect(words).toHaveCSS("font-size", text);
        await expect(words).toHaveCSS("line-height", line);
        await expect(words).toHaveCSS("font-weight", "400");
        const card = (await cardOf(page, title).boundingBox())!;
        const mark = width < 640 ? 62 : 106;
        // From the card's edge: space, logo, space, line, then the words.
        expect((await words.boundingBox())!.y - card.y).toBeCloseTo(
          above * 3 + mark + 1,
          0,
        );
      }
    });
  }

  for (const width of [320, 390, 768, 1280]) {
    for (const hasDraft of [true, false]) {
      test(`has Create rule in the top bar only, ${hasDraft ? "with" : "without"} a draft at ${width}`, async ({
        page,
      }) => {
        await openProfile(page, width, hasDraft ? {} : null);
        const create = page.getByRole("link", {
          name: "Create rule",
          exact: true,
        });
        await expect(create).toHaveCount(1);
        await expect(
          page.getByRole("banner").getByRole("link", { name: "Create rule" }),
        ).toBeInViewport({ ratio: 1 });
        const options = page.getByRole("navigation", { name: "Your options" });
        await expect(options.getByRole("listitem")).toHaveCount(4);
        await expect(options.getByText("Create rule")).toHaveCount(0);
      });
    }
  }

  test("shows a draft in its saved color and saves nothing", async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET" && /\/api\/drafts/.test(request.url()))
        writes.push(request.method());
    });
    await openProfile(page, 390, { previewSurfaceColor: "hsl(150, 60%, 80%)" });
    await expect(cardOf(page, DRAFT)).toHaveCSS(
      "background-color",
      "rgb(173, 235, 204)",
    );
    await page.waitForLoadState("networkidle");
    expect(writes).toEqual([]);
  });

  test("keeps a link dark enough to read under the pointer", async ({
    page,
    isMobile,
  }) => {
    await openProfile(page, 1440);
    const link = cardOf(page, DRAFT).getByText("Continue", { exact: true });
    await link.hover();
    // A phone has no pointer, so nothing changes there.
    await expect(link).toHaveCSS(
      "color",
      isMobile ? "rgb(0, 0, 0)" : "rgb(70, 70, 70)",
    );
  });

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
