import { expect, test, type Locator, type Page } from "@playwright/test";
import modal from "../../messages/en/modals/deleteAccount.json";
import profile from "../../messages/en/pages/profile.json";

const WIDTHS = [390, 768, 1024, 1280];
const at = "2026-12-01T10:00:00.000Z";
const TITLES = [
  "Oak Street Garden",
  "Hawthorn Row Seed Library and Tool Share",
  "Donaudampfschifffahrtsgesellschaft",
];

async function openProfile(page: Page, width: number, titles: string[]) {
  await page.setViewportSize({ width, height: 900 });
  const replies: Record<string, unknown> = {
    "auth/session": { user: { id: "u1", email: "ana@example.org" } },
    "rules/me": {
      rules: titles.map((title, i) => ({
        id: `r${i}`,
        title,
        summary: "We grow food on a shared lot.",
        createdAt: at,
        updatedAt: at,
        role: "owner",
        logoUrl: null,
        surfaceColor: null,
      })),
    },
    "drafts/me": { draft: null },
  };
  for (const [path, body] of Object.entries(replies)) {
    await page.route(`**/api/${path}`, (route) =>
      route.fulfill({ json: body }),
    );
  }
  await page.goto("/profile");
  await expect(page.getByTestId("profile-shapes")).toHaveCount(0);
  await expect(option(page)).toBeVisible();
}

const option = (page: Page) =>
  page.getByRole("button", { name: profile.deleteAccount, exact: true });

async function expectType(words: Locator, size: number, line: number) {
  await expect.soft(words).toHaveCSS("font-size", `${size}px`);
  await expect.soft(words).toHaveCSS("line-height", `${line}px`);
}

/** Where the first line of these words stands. */
const baseline = (found: Locator, words: string) =>
  found.evaluate((el, words) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode as Text;
      if (text.data.trim() !== words) continue;
      // An empty inline block stands on the baseline of its line.
      const line = document.createElement("span");
      const mark = document.createElement("span");
      mark.style.display = "inline-block";
      text.before(line);
      line.append(mark, text);
      const { bottom } = mark.getBoundingClientRect();
      line.replaceWith(text);
      return bottom;
    }
    throw new Error(`No "${words}" here`);
  }, words);

const boxOf = async (found: Locator) => (await found.boundingBox())!;

const cutOff = (found: Locator) =>
  found.evaluateAll((els) =>
    els
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent),
  );

test.describe("Profile text sizes", () => {
  for (const width of WIDTHS) {
    const phone = width < 640;

    test(`draws the heading, its line and the options at ${width}`, async ({
      page,
    }) => {
      await openProfile(page, width, TITLES.slice(0, 1));
      const heading = page.getByRole("heading", { level: 1 });
      await expectType(heading, phone ? 28 : 36, phone ? 36 : 44);
      const line = heading.locator("xpath=following-sibling::p");
      await expectType(line, phone ? 14 : 16, phone ? 20 : 24);
      expect.soft((await boxOf(line)).width).toBeLessThanOrEqual(560);
      const [above, below] = [await boxOf(heading), await boxOf(line)];
      expect
        .soft(below.y - above.y - above.height)
        .toBeCloseTo(phone ? 4 : 8, 0);
      await expectType(option(page).locator("p"), 16, 20);
    });

    test(`stands the empty card's button and link on one line at ${width}`, async ({
      page,
    }) => {
      await openProfile(page, width, []);
      const title = page.getByRole("heading", { name: profile.emptyCardTitle });
      await expectType(title, 20, 28);
      const words = title.locator("xpath=following-sibling::p");
      await expectType(words, 16, 24);
      expect.soft((await boxOf(words)).width).toBeLessThanOrEqual(560);

      const card = title.locator("..");
      const create = await baseline(card, profile.emptyCardCreate);
      const browse = await baseline(card, profile.emptyCardBrowse);
      expect(Math.abs(create - browse)).toBeLessThanOrEqual(1);
    });

    test(`keeps each Rule clear of its files in Delete account at ${width}`, async ({
      page,
    }) => {
      // A dialog that is still moving in has no fixed place to measure.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openProfile(page, width, TITLES);
      await option(page).click();
      const dialog = page.getByRole("dialog");
      await expectType(
        dialog.getByText(modal.yourRules, { exact: true }),
        16,
        20,
      );
      const rows = dialog.getByRole("listitem");
      await expect(rows).toHaveCount(TITLES.length);

      for (const [i, title] of TITLES.entries()) {
        const row = rows.nth(i);
        const name = row.getByText(title, { exact: true });
        const pdf = row.getByRole("button", { name: /^PDF/ });
        const markdown = row.getByRole("button", { name: /^Markdown/ });
        await expectType(name, 14, 18);
        await expectType(name.locator("xpath=following-sibling::p"), 14, 20);
        await expectType(pdf, 14, 18);

        const files = await baseline(row, modal.exportPdf);
        expect
          .soft(Math.abs(files - (await baseline(row, modal.exportMarkdown))))
          .toBeLessThanOrEqual(1);

        const words = await boxOf(name.locator(".."));
        const [first, second] = [await boxOf(pdf), await boxOf(markdown)];
        expect.soft(first.x + first.width).toBeLessThanOrEqual(second.x);
        const below = first.y >= words.y + words.height;
        if (!phone) expect.soft(below).toBe(false);
        if (!below) {
          expect.soft(words.x + words.width).toBeLessThanOrEqual(first.x);
          expect
            .soft(Math.abs(files - (await baseline(row, title))))
            .toBeLessThanOrEqual(1);
        }

        const edge = await boxOf(row);
        expect
          .soft(second.x + second.width)
          .toBeLessThanOrEqual(edge.x + edge.width);
        expect
          .soft(second.y + second.height)
          .toBeLessThanOrEqual(edge.y + edge.height);
      }
      expect(await cutOff(rows.locator("p"))).toEqual([]);
      expect(await cutOff(rows)).toEqual([]);
      expect(await cutOff(dialog)).toEqual([]);
    });
  }
});
