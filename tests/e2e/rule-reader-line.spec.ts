import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const INVITED = "The people you invite can read it.";
const ANYONE = "Anyone with the link can read it.";
const MAKER = "ana@example.org";

/** The finished Rule and its link, answered here. `fail` makes the next change fail. */
async function openFinishedRule(
  page: Page,
  { isGuest, isLinkOn = false }: { isGuest: boolean; isLinkOn?: boolean },
) {
  const server = { isLinkOn, fail: false };
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: isGuest ? null : { id: "u1", email: MAKER } },
    }),
  );
  await page.route("**/api/rules/r0/share", (route) => {
    if (route.request().method() === "PATCH") {
      if (server.fail) return route.fulfill({ status: 503, json: {} });
      server.isLinkOn =
        route.request().postDataJSON().visibility === "shared_by_link";
    }
    const on = server.isLinkOn;
    return route.fulfill({
      json: {
        share: {
          visibility: on ? "shared_by_link" : "private",
          shareSlug: on ? "k7f2-9qxm" : null,
          shareUrl: `http://127.0.0.1/${on ? "r/k7f2-9qxm" : "rules/r0"}`,
          shareUrlDisplay: on ? "127.0.0.1/r/k7f2-9qxm" : null,
          title: "Fern Street Garden",
          ownerEmail: isGuest ? null : MAKER,
          ownerInitials: isGuest ? null : "A",
          readers: [],
          copyEnabled: true,
        },
      },
    });
  });
  await page.addInitScript(
    (rule) => sessionStorage.setItem("createFlow.lastPublished", rule),
    JSON.stringify({
      id: "r0",
      title: "Fern Street Garden",
      summary: "We grow food together.",
      document: { sections: [] },
      finishedAt: "2026-12-01T10:00:00.000Z",
      ownerEmail: isGuest ? null : MAKER,
    }),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  return server;
}

const line = (page: Page, words: string) =>
  page.getByRole("button", { name: words, exact: true });

async function turnOn(page: Page, isGuest: boolean) {
  const dialog = page.getByRole("dialog");
  if (!isGuest) {
    await dialog.getByRole("button", { name: "Share by link" }).click();
  }
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Turn on link" }).click();
}

for (const isGuest of [false, true]) {
  const who = isGuest ? "a guest" : "the maker";

  test(`${who} opens Share from the line, and it follows the link`, async ({
    page,
  }) => {
    await openFinishedRule(page, { isGuest });
    const dialog = page.getByRole("dialog");
    // Behind the dialog it is out of reach, so it is read by its words.
    const words = (text: string) => page.getByText(text, { exact: true });

    await line(page, INVITED).press("Enter");
    await expect(dialog).toBeVisible();
    await turnOn(page, isGuest);
    await expect(words(ANYONE)).toBeVisible();
    await expect(words(INVITED)).toHaveCount(0);

    const turnOff = dialog.getByRole("button", { name: "Turn off link" });
    await turnOff.click();
    if (!isGuest) await turnOff.click();
    await expect(words(INVITED)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(line(page, INVITED)).toBeFocused();

    await page.keyboard.press("Space");
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole("button", { name: /^Close/ })
      .first()
      .click();
    await expect(dialog).toBeHidden();
    await expect(line(page, INVITED)).toBeFocused();
  });

  test(`the line stays as it was for ${who} when the link does not turn on`, async ({
    page,
  }) => {
    const server = await openFinishedRule(page, { isGuest });
    await line(page, INVITED).click();
    server.fail = true;
    await turnOn(page, isGuest);
    await expect(
      page.getByRole("dialog").getByText(/^The link did not turn on/),
    ).toBeVisible();
    await expect(page.getByText(INVITED, { exact: true })).toBeVisible();
  });
}

test("the words on Turn on link keep the button's color while it changes", async ({
  page,
}) => {
  await openFinishedRule(page, { isGuest: false });
  await line(page, INVITED).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Share by link" }).click();
  const turnOnLink = dialog.getByRole("button", { name: "Turn on link" });
  await expect(turnOnLink).toBeDisabled();

  const box = dialog.getByRole("checkbox");
  for (const checked of [true, false]) {
    const recorder = await turnOnLink.evaluateHandle((button) => {
      const record = { frames: [] as string[][], stop: () => {} };
      const onFrame = () => {
        record.frames.push(
          [button, ...button.querySelectorAll("span span")].map(
            (part) => getComputedStyle(part).color,
          ),
        );
        const frame = requestAnimationFrame(onFrame);
        record.stop = () => cancelAnimationFrame(frame);
      };
      onFrame();
      return record;
    });
    await box.setChecked(checked);
    const frames = await recorder.evaluate(async (record) => {
      await new Promise((done) => setTimeout(done, 500));
      record.stop();
      return record.frames;
    });
    // Two words, and more than the first and last color, so the change was seen.
    expect(frames[0]).toHaveLength(3);
    expect(new Set(frames.map(([own]) => own)).size).toBeGreaterThan(2);
    expect(frames.filter((colors) => new Set(colors).size > 1)).toEqual([]);
  }
});

for (const [width, height] of [
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
]) {
  test(`the line stands under who can edit at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openFinishedRule(page, { isGuest: false, isLinkOn: true });
    const opener = line(page, ANYONE);
    await expect(opener).toHaveCSS("text-decoration-line", "underline");
    const canEdit = page.getByText(
      `Only you can edit this Rule, logged in as ${MAKER}.`,
    );
    const above = (await canEdit.boundingBox())!;
    const box = (await opener.boundingBox())!;
    expect(box.x).toBeCloseTo(above.x, 0);
    expect(box.y - (above.y + above.height)).toBeCloseTo(4, 0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}

for (const [width, height] of [
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [390, 844],
]) {
  test(`Turn on link is off until the box is checked at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openFinishedRule(page, { isGuest: false });
    await line(page, INVITED).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Share by link" }).click();
    const button = dialog.getByRole("button", { name: "Turn on link" });
    const box = dialog.getByRole("checkbox");
    const place = async () => {
      const { x, y, width: wide, height: tall } = (await button.boundingBox())!;
      return [x, y, wide, tall];
    };
    const fill = () =>
      button.evaluate((el) => getComputedStyle(el).backgroundColor);

    await expect(button).toBeDisabled();
    const gray = await fill();
    // The dialog rises as it opens. `finished` would throw for a motion cut short.
    await expect
      .poll(() =>
        dialog.evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter(({ playState }) => playState === "running").length,
        ),
      )
      .toBe(0);
    const before = await place();
    await box.focus();
    await page.keyboard.press("Space");
    await expect(button).toBeEnabled();
    await expect(box).toBeFocused();
    await expect.poll(fill).not.toBe(gray);
    for (const [index, value] of (await place()).entries())
      expect(value).toBeCloseTo(before[index], 1);

    await page.keyboard.press("Space");
    await expect(button).toBeDisabled();
    await expect(box).toBeFocused();
    await expect(dialog.getByText("Check the box above first.")).toHaveCount(0);

    await page.keyboard.press("Space");
    await button.press("Enter");
    await expect(
      dialog.getByRole("button", { name: "Turn off link" }),
    ).toBeVisible();
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  });
}

/**
 * What everyone else sees. Skipped unless TEST_DATABASE_URL is the one the app
 * under test runs with (docs/testing-guide.md). It adds rows, and removes the
 * public one, which other tests would meet on Home.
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

  const agreed = {
    agreementRecordedAt: new Date(),
    agreementDate: "25 April 2027",
    agreementHow: "By consensus at the spring meeting.",
  };
  for (const [name, record, heading] of [
    ["agreed", agreed, "Agreed 25 April 2027"],
    [
      "changed since",
      { ...agreed, agreementChanged: true },
      "Agreed 25 April 2027. Changed since then.",
    ],
    ["not agreed", {}, "Not yet agreed"],
  ] as const) {
    test(`says when its community agreed: ${name}`, async ({ page }) => {
      // The form of a share link's name. Any other form is not found.
      const mark = randomUUID().slice(4, 13);
      const email = `maker-${mark}@example.org`;
      const { id: userId } = await prisma.user.create({ data: { email } });
      const rule = (visibility: "shared_by_link" | "public_and_featured") =>
        prisma.publishedRule.create({
          data: {
            userId,
            title: `Oak Garden ${mark}`,
            summary: "We grow food together.",
            document: { sections: [] },
            visibility,
            shareSlug: visibility === "shared_by_link" ? mark : null,
            ...record,
          },
        });
      await rule("shared_by_link");
      const { id } = await rule("public_and_featured");

      try {
        for (const path of [`/r/${mark}`, `/rules/${id}`]) {
          const response = await page.goto(path);
          await expect(page.getByText(heading, { exact: true })).toBeVisible();
          await expect(page.getByText(agreed.agreementHow)).toHaveCount(
            name === "not agreed" ? 0 : 1,
          );
          expect(await response!.text()).not.toContain(email);
          for (const words of [INVITED, ANYONE]) {
            await expect(page.getByText(words)).toHaveCount(0);
          }
        }
      } finally {
        await prisma.publishedRule.delete({ where: { id } });
      }
    });
  }
});
