import { expect, test, type Locator, type Page } from "@playwright/test";
import hydration from "../../messages/en/create/draftHydration.json";
import copy from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import topNav from "../../messages/en/create/topNav.json";
import questions from "../../messages/en/components/draftQuestion.json";
import { browserDraft, putDraft } from "./helpers";

const leave = questions.unsentInvites;
const MEANING = "We tend the soil before we take from it, in every season.";
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together on a shared lot.",
  selectedCoreValueIds: ["ecology", "art"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
    { id: "art", label: "Art", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: MEANING, signals: "Bare beds." },
    art: { meaning: MEANING, signals: "Bare walls." },
  },
};
const people = (count: number) =>
  Array.from({ length: count }, (_, i) => `member${i + 1}@example.org`);

async function openInvite(
  page: Page,
  view: { width: number; height: number },
  count: number,
) {
  await page.setViewportSize(view);
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: { user: { id: "u1", email: "maya@example.org" } } }),
  );
  await page.route("**/api/drafts/me*", (route) =>
    route.fulfill({ json: { draft: null } }),
  );
  await page.addInitScript(
    (draft) => {
      if (sessionStorage.getItem("e2e-seeded")) return;
      sessionStorage.setItem("e2e-seeded", "1");
      localStorage.setItem("create-flow-anonymous", draft);
    },
    JSON.stringify({ ...DRAFT, stakeholderEmails: people(count) }),
  );
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await expect(button(page, copy.sendInvitations)).toBeEnabled();
}

/** The same step for a finished Rule that these people can read. */
async function openForRule(
  page: Page,
  view: { width: number; height: number },
  readers: string[],
) {
  await openInvite(page, view, 0);
  await page.route("**/api/rules/r1/stakeholders", (route) =>
    route.fulfill({
      json: {
        stakeholders: readers.map((email) => ({
          id: email,
          email,
          invitedAt: "2026-12-20T10:00:00.000Z",
          acceptedAt: null,
          status: "pending",
        })),
      },
    }),
  );
  await page.evaluate(() => {
    sessionStorage.setItem(
      "createFlow.lastPublished",
      JSON.stringify({
        id: "r1",
        title: "Fern Street Garden",
        document: { sections: [] },
      }),
    );
  });
  await putDraft(page, null);
  await page.goto(
    "/create/confirm-stakeholders?manageStakeholders=1&reviewReturn=completed",
    { waitUntil: "networkidle" },
  );
}

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const address = (page: Page) =>
  page.getByRole("textbox", { name: copy.emailLabel });
const box = async (item: Locator) => (await item.boundingBox())!;
const scrollToEnd = (page: Page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll("main, main *")) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY)) {
        el.scrollTop = el.scrollHeight;
      }
    }
  });

for (const view of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`the names pass under the email field at ${view.width}`, async ({
    page,
    browserName,
  }) => {
    await openInvite(page, view, 30);
    const top = (await box(page.getByRole("main"))).y;
    const field = address(page);
    await scrollToEnd(page);
    const pinned = await box(field);
    expect(pinned.y - top).toBeGreaterThan(0);
    expect(pinned.y - top).toBeLessThan(60);

    // Going back up by keyboard, each button comes out from under the field.
    await button(page, `Remove member30@example.org`).focus();
    const below = (await box(page.getByText(copy.emailHint))).y;
    const footer = (await box(button(page, copy.sendInvitations))).y;
    // Safari's own Tab skips buttons.
    const back = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
    for (let i = 29; i > 0; i--) {
      await page.keyboard.press(back);
      const remove = button(page, `Remove member${i}@example.org`);
      await expect(remove).toBeFocused();
      const at = await box(remove);
      expect(at.y).toBeGreaterThan(below);
      expect(at.y + at.height).toBeLessThan(footer);
    }
  });
}

test("a short list still lets the preview scroll away at 1280", async ({
  page,
}) => {
  await openInvite(page, { width: 1280, height: 800 }, 0);
  const title = page.getByRole("heading", { level: 1 });
  const before = await box(title);
  await expect(page.getByText(MEANING).first()).toBeInViewport();
  await scrollToEnd(page);
  await expect(page.getByText(MEANING).first()).not.toBeInViewport();
  await expect(address(page)).toBeInViewport({ ratio: 1 });
  expect(await box(title)).toEqual(before);
});

test("the email field is on the first screen at 640 by 800", async ({
  page,
}) => {
  await openInvite(page, { width: 640, height: 800 }, 3);
  await expect(address(page)).toBeInViewport({ ratio: 1 });
});

for (const [width, side, wide] of [
  [390, 20, 350],
  [639, 20, 564],
  [640, 32, 576],
  [768, 32, 704],
  [1023, 0, 704],
]) {
  test(`the preview, the field with Add, the list and the message are ${wide} wide at ${width}`, async ({
    page,
  }) => {
    await openInvite(page, { width, height: 1024 }, 3);
    const add = await box(button(page, copy.add));
    const parts: [string, number, number][] = [
      ["field and Add", (await box(address(page))).x, add.x + add.width],
    ];
    const list = page.getByText("member3@example.org", { exact: true });
    for (const [what, part] of [
      ["preview", page.getByText(copy.previewCaption).locator("xpath=..")],
      ["list", list.locator("xpath=../../..")],
      ["message", page.locator("#invite-message")],
    ] as const) {
      const at = await box(part);
      parts.push([what, at.x, at.x + at.width]);
    }
    for (const [what, left, right] of parts) {
      expect([what, Math.round(right - left)]).toEqual([what, wide]);
      if (side) expect([what, Math.round(left)]).toEqual([what, side]);
      expect(Math.round(left)).toBe(Math.round(parts[0][1]));
    }
  });
}

test("every footer button is whole at 320", async ({ page }) => {
  await openInvite(page, { width: 320, height: 568 }, 3);
  for (const name of [
    "Back",
    copy.finishWithoutInviting,
    copy.sendInvitations,
  ]) {
    const at = await box(button(page, name));
    expect(at.x).toBeGreaterThanOrEqual(0);
    expect(at.x + at.width).toBeLessThanOrEqual(320);
  }
});

for (const view of [
  { width: 320, height: 568 },
  { width: 640, height: 800 },
]) {
  test(`a finished Rule's footer is one row at ${view.width}`, async ({
    page,
  }) => {
    await openForRule(page, view, people(2));
    await expect(page.getByText(copy.descriptionInvited)).toBeVisible();
    await address(page).fill("member3@example.org");
    await button(page, copy.add).click();

    const row = [];
    for (const name of ["Back", copy.done, copy.sendInvitations]) {
      row.push(await box(button(page, name)));
    }
    const [back, done, send] = row;
    expect(back.x).toBeGreaterThanOrEqual(0);
    expect(done.x).toBeGreaterThanOrEqual(back.x + back.width);
    expect(send.x).toBeGreaterThanOrEqual(done.x + done.width);
    expect(send.x + send.width).toBeLessThanOrEqual(view.width);
    const middle = send.y + send.height / 2;
    for (const at of row) {
      expect(Math.abs(at.y + at.height / 2 - middle)).toBeLessThan(2);
    }
    await expect(address(page)).toBeInViewport({ ratio: 1 });
  });
}

for (const view of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`sending ends on this page and moves nothing at ${view.width}`, async ({
    page,
  }) => {
    await openInvite(page, view, 2);
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/rules", async (route) => {
      await held;
      await route.fulfill({ json: { rule: { id: "r1", title: DRAFT.title } } });
    });
    await page.route("**/api/rules/r1/stakeholders", (route) =>
      route.fulfill({
        json: {
          stakeholders: people(2).map((email) => ({
            id: email,
            email,
            invitedAt: "2026-12-20T10:00:00.000Z",
            acceptedAt: null,
            status: "pending",
          })),
        },
      }),
    );
    const names = page.getByText(/^member\d@/);
    const send = button(page, copy.sendInvitations);
    const wide = (await box(send)).width;
    const places = async () => [
      await box(page.getByRole("heading", { level: 1 })),
      ...(await Promise.all((await names.all()).map(box))).map(({ y }) => y),
    ];
    const before = await places();
    await send.click();
    const sending = button(page, copy.sending);
    await expect(sending).toBeFocused();
    expect((await box(sending)).width).toBeCloseTo(wide, 0);
    release();

    await expect(button(page, copy.done)).toBeFocused();
    await expect(page.getByText(copy.onTheirWay)).toBeInViewport();
    await expect(page.getByText(copy.canRead, { exact: true })).toHaveCount(2);
    expect(await places()).toEqual(before);
    await expect(page).toHaveURL(/confirm-stakeholders/);
  });
}

for (const view of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`Save and exit without a connection keeps the page and its changes at ${view.width}`, async ({
    page,
    context,
  }) => {
    await openInvite(page, view, 2);
    const [reached, missed] = people(2);
    let isCut = false;
    let rule: Record<string, unknown> = {};
    const changes: string[] = [];
    await page.route(/\/api\/rules(\/|$)/, async (route) => {
      if (isCut) return route.abort("internetdisconnected");
      const request = route.request();
      const method = request.method();
      const { pathname } = new URL(request.url());
      if (method !== "GET") changes.push(`${method} ${pathname}`);
      if (pathname.includes("/stakeholders")) {
        const reader = {
          id: "s1",
          email: reached,
          invitedAt: "2026-12-20T10:00:00.000Z",
          status: "pending",
        };
        return route.fulfill({ json: { stakeholders: [reader] } });
      }
      if (method === "POST") rule = { ...request.postDataJSON(), id: "r1" };
      return route.fulfill({
        json: { rule, viewerIsOwner: true, failedEmails: [missed] },
      });
    });

    await button(page, copy.sendInvitations).click();
    await expect(page.getByText(copy.sendFailedTitleOne)).toBeVisible();
    await button(page, `Remove ${reached}`).click();
    changes.length = 0;

    const saveAndExit = async () => {
      await button(page, topNav.saveAndExit).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: leave.proceed })
        .click();
    };
    isCut = true;
    await context.setOffline(true);
    await saveAndExit();
    const notSaved = page.getByText(topNav.draftSaveBannerTitle);
    await expect(notSaved).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByText(topNav.draftSaveBannerDescription),
    ).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(hydration.ruleNotLoadedTitle)).toHaveCount(0);
    await expect(page).toHaveURL(/confirm-stakeholders/);
    await expect(page.getByText(missed, { exact: true })).toBeVisible();
    await expect(page.getByText(reached)).toHaveCount(0);

    isCut = false;
    await context.setOffline(false);
    await button(page, hydration.loadFailedRetry).click();
    await expect(notSaved).toHaveCount(0);
    expect(changes).toEqual([]);
    await saveAndExit();
    await expect(page).toHaveURL(/\/$/);
    expect(changes).toEqual([
      "PATCH /api/rules/r1",
      "DELETE /api/rules/r1/stakeholders/s1",
    ]);
  });
}

for (const view of [
  { width: 320, height: 568 },
  { width: 1280, height: 800 },
]) {
  test(`the question before leaving names is whole at ${view.width}`, async ({
    page,
  }) => {
    await openForRule(page, view, []);
    await address(page).fill("member1@example.org");
    await button(page, copy.add).click();
    await button(page, "Exit").click();

    const question = page.getByRole("dialog");
    for (const item of [
      question.getByText(leave.description),
      question.getByRole("button", { name: leave.keep }),
      question.getByRole("button", { name: leave.proceed }),
    ]) {
      await expect(item).toBeInViewport({ ratio: 1 });
    }
    await question.getByRole("button", { name: leave.keep }).press("Enter");
    await expect(page.getByText("member1@example.org")).toBeVisible();
    await expect(button(page, "Exit")).toBeFocused();

    await button(page, "Exit").click();
    await question.getByRole("button", { name: leave.proceed }).press("Enter");
    await expect(page).toHaveURL(/\/$/);
    expect(JSON.stringify(await browserDraft(page))).not.toContain(
      "member1@example.org",
    );
  });
}

test("the preview's words are as drawn", async ({ page }) => {
  await openInvite(page, { width: 1280, height: 800 }, 0);
  const preview = page.getByText(copy.previewCaption).locator("..");
  for (const [words, size, line, weight, color] of [
    [DRAFT.communityContext, "14px", "20px", "400", "rgb(70, 70, 70)"],
    ["Values", "16px", "20px", "500", "rgb(48, 48, 48)"],
    ["Ecology", "14px", "18px", "500", "rgb(0, 0, 0)"],
  ] as const) {
    const text = preview.getByText(words, { exact: true });
    await expect(text).toHaveCSS("font-size", size);
    await expect(text).toHaveCSS("line-height", line);
    await expect(text).toHaveCSS("font-weight", weight);
    await expect(text).toHaveCSS("color", color);
  }
});
