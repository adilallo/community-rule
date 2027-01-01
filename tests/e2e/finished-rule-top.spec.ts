import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { TEAM_RULE_TITLE } from "../../lib/create/teamRule";
import completed from "../../messages/en/create/reviewAndComplete/completed.json";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import {
  doubleText,
  expectRuleTop,
  ruleTop,
  stubDestructiveApis,
} from "./helpers";

const WINDOWS = [
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const;
const MAKER = "ana@example.org";
const SUMMARY =
  "Neighbors on Juniper Street who cook and share food twice a week.";
const DOCUMENT = {
  sections: ["Values", "Communication"].map((categoryName) => ({
    categoryName,
    entries: [
      { title: "Care", body: "We look after one another. ".repeat(60) },
    ],
  })),
};

async function openMakersRule(page: Page, { isGuest = false } = {}) {
  await stubDestructiveApis(page);
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: isGuest ? null : { id: "u1", email: MAKER } },
    }),
  );
  // The line on who can read it shows once this has come back.
  await page.route("**/api/rules/r0/share", (route) =>
    route.fulfill({
      json: {
        share: {
          visibility: "private",
          shareSlug: null,
          shareUrl: "http://127.0.0.1/rules/r0",
          shareUrlDisplay: null,
          title: "Juniper Street Food Share",
          ownerEmail: isGuest ? null : MAKER,
          ownerInitials: isGuest ? null : "A",
          readers: [],
          copyEnabled: true,
        },
      },
    }),
  );
  await page.addInitScript(
    (rule) => sessionStorage.setItem("createFlow.lastPublished", rule),
    JSON.stringify({
      id: "r0",
      title: "Juniper Street Food Share",
      summary: SUMMARY,
      document: DOCUMENT,
      finishedAt: "2026-12-01T10:00:00.000Z",
      ...(isGuest ? { guestBanner: "claimHint" } : { ownerEmail: MAKER }),
    }),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  await expect(page.getByText(completed.notYetAgreed)).toBeVisible();
}

const scrollbars = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("*")].filter(
        (el) =>
          el.scrollHeight > el.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(el).overflowY),
      ).length,
  );

for (const [width, height] of WINDOWS) {
  test.describe(`The top of a finished Rule at ${width}`, () => {
    test.use({ viewport: { width, height } });

    test("is logo, name, text and status box for the maker", async ({
      page,
    }) => {
      await openMakersRule(page);
      await expectRuleTop(page, width);
      const { room, scrolls } = await ruleTop(page);
      const bar = (await page.getByRole("banner").boundingBox())!;
      expect(room).toBeCloseTo(bar.y + bar.height, 0);
      expect(scrolls).toBe(false);
      if (width >= 1024) expect(await scrollbars(page)).toBe(1);
    });

    test("has the offer to log in 16 above the status box", async ({
      page,
    }) => {
      await openMakersRule(page, { isGuest: true });
      const offer = page
        .getByRole("alert")
        .filter({ hasText: completed.guestClaimHintTitle });
      await expect(offer).toBeVisible();
      const notice = (await offer.boundingBox())!;
      const { description, status } = await ruleTop(page);
      expect(notice.y - description!.bottom).toBeCloseTo(24, 0);
      expect(status!.y - notice.y - notice.height).toBeCloseTo(16, 0);

      const words = offer.getByText(completed.onlyThisBrowserCanEdit);
      await expect(words).toHaveCSS("font-size", "16px");
      await expect(words).toHaveCSS("line-height", "24px");
      await expect(
        page.getByText(completed.onlyThisBrowserCanEdit),
      ).toHaveCount(1);
    });

    test("is the same on an example Rule, also behind Make a copy", async ({
      page,
    }) => {
      await page.route("**/api/auth/session", (route) =>
        route.fulfill({ json: { user: { id: "u1", email: MAKER } } }),
      );
      await page.goto("/use-cases/mutual-aid-colorado/rule", {
        waitUntil: "networkidle",
      });
      await expectRuleTop(page, width);
      const before = await ruleTop(page);
      await page.getByRole("button", { name: /^Make a copy/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await ruleTop(page)).toEqual(before);
    });

    test("is the same on the team's Rule over Home", async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: `Open ${TEAM_RULE_TITLE}’s Rule` })
        .click();
      const dialog = page.getByRole("dialog", { name: TEAM_RULE_TITLE });
      await expect(dialog).toBeVisible();
      // A dialog that is still moving in has no fixed place to measure.
      await expect
        .poll(() =>
          dialog.evaluate(
            (node) =>
              node
                .getAnimations({ subtree: true })
                .filter(({ playState }) => playState === "running").length,
          ),
        )
        .toBe(0);
      await expectRuleTop(page, width);
    });
  });
}

for (const [name, height, isDouble] of [
  ["in a low window", 600, false],
  ["with text at twice its size", 600, true],
] as const) {
  test(`the maker reaches everything beside the Rule ${name}`, async ({
    page,
    browserName,
    isMobile,
  }) => {
    test.skip(isMobile, "A phone has no Tab and no wheel.");
    await page.setViewportSize({ width: 1024, height });
    await openMakersRule(page, { isGuest: true });
    if (isDouble) await doubleText(page.locator(".title-column"));
    const column = page.locator(".title-column");
    const canRead = column.getByRole("button", {
      name: completed.invitedPeopleCanRead,
    });
    const addDate = column.getByRole("button", {
      name: completed.recordAgreement,
    });

    await addDate.focus();
    await expect(addDate).toBeInViewport({ ratio: 1 });
    // Safari's Tab passes over buttons unless Option is held.
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    await expect(canRead).toBeFocused();
    await expect(canRead).toBeInViewport({ ratio: 1 });

    await column.evaluate((node) => node.scrollTo(0, 0));
    await expect(column.locator("svg, img").first()).toBeInViewport({
      ratio: 1,
    });
    await column.hover();
    // One turn moves Firefox by at most the height of the column.
    await expect(async () => {
      await page.mouse.wheel(0, 3000);
      await expect(canRead).toBeInViewport({ ratio: 1, timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

/**
 * What everyone else reads. Skipped unless TEST_DATABASE_URL is the one the app
 * under test runs with (docs/testing-guide.md). It adds rows, and removes the
 * public ones, which other tests would meet on Home.
 */
test.describe("a Rule on a page anyone can open", () => {
  const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
  test.skip(!databaseUrl, "Needs the app's own test database");
  const prisma = new PrismaClient({
    datasourceUrl: databaseUrl || undefined,
    log: [],
  });
  test.beforeAll(() =>
    onThrowawayDatabase(prisma, databaseUrl, async () => {}),
  );
  test.afterAll(() => prisma.$disconnect());

  async function withRules(check: (_paths: string[]) => Promise<void>) {
    // The form of a share link's name. Any other form is not found.
    const mark = randomUUID().slice(4, 13);
    const { id: userId } = await prisma.user.create({
      data: { email: `maker-${mark}@example.org` },
    });
    const add = (visibility: "shared_by_link" | "public_and_featured") =>
      prisma.publishedRule.create({
        data: {
          userId,
          title: "Juniper Street Food Share",
          summary: SUMMARY,
          document: DOCUMENT,
          visibility,
          shareSlug: visibility === "shared_by_link" ? mark : null,
        },
      });
    await add("shared_by_link");
    const { id } = await add("public_and_featured");
    try {
      await check([`/r/${mark}`, `/rules/${id}`]);
    } finally {
      await prisma.publishedRule.delete({ where: { id } });
    }
  }

  test("has the same top", async ({ page }) => {
    await withRules(async (paths) => {
      for (const path of paths) {
        await page.goto(path, { waitUntil: "networkidle" });
        for (const [width, height] of WINDOWS) {
          await page.setViewportSize({ width, height });
          await expectRuleTop(page, width);
        }
      }
    });
  });

  test("starts its first printed page with the logo and the Rule", async ({
    page,
  }) => {
    await withRules(async (paths) => {
      await page.setViewportSize({ width: 720, height: 960 });
      await page.emulateMedia({ media: "print" });
      for (const path of paths) {
        await page.goto(path, { waitUntil: "networkidle" });
        const { room, logo, status, section } = await ruleTop(page);
        expect(logo.y - room).toBeCloseTo(32, 0);
        expect(section.y - status!.bottom).toBeCloseTo(40, 0);
        expect(section.bottom).toBeLessThan(960);
      }
    });
  });
});
