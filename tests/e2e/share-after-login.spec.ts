import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import login from "../../messages/en/pages/login.json";

/**
 * A login that ended while Share was open. The mail opens a new tab, which unit
 * tests cannot: it knows only what the link and this browser hold.
 */
const RULE = {
  id: "r0",
  title: "Fern Street Garden",
  summary: "We grow food together.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
  },
  finishedAt: "2026-12-01T10:00:00.000Z",
};
const SHARE = {
  visibility: "private",
  shareSlug: null,
  shareUrl: "http://127.0.0.1/rules/r0",
  shareUrlDisplay: null,
  title: RULE.title,
  ownerEmail: "ana@example.org",
  ownerInitials: "A",
  readers: [],
  copyEnabled: true,
};
const ADDRESS = "sam@example.org";

const share = (page: Page) =>
  page.getByRole("dialog", { name: "Share this Rule" });
const people = (page: Page) =>
  share(page).getByRole("textbox", { name: "Add people by email" });

const OPEN_AGAIN = "/create/completed?ruleId=r0&share=1";
const HOUR_MS = 60 * 60 * 1000;

/** Owner changes answer 401 until `logIn`. `changes` holds every one asked for. */
async function serve(context: BrowserContext) {
  let viewer: string | null = null;
  const next: string[] = [];
  const changes: string[] = [];
  await context.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: { user: { id: "u1", email: viewer ?? SHARE.ownerEmail } },
    }),
  );
  await context.route("**/api/auth/magic-link/request", (route) => {
    next.push(route.request().postDataJSON().next);
    return route.fulfill({ json: { ok: true } });
  });
  await context.route("**/api/rules/r0", (route) =>
    route.fulfill({
      json: {
        viewerIsOwner: (viewer ?? SHARE.ownerEmail) === SHARE.ownerEmail,
        rule: RULE,
      },
    }),
  );
  await context.route("**/api/rules/r0/**", (route) => {
    const method = route.request().method();
    if (method !== "GET") {
      changes.push(method);
      if (viewer === null) {
        return route.fulfill({
          status: 401,
          json: { error: { code: "unauthorized", message: "Unauthorized" } },
        });
      }
    }
    return route.fulfill({ json: { ok: true, share: SHARE } });
  });
  return { next, changes, logIn: (email: string) => (viewer = email) };
}

async function openShare(page: Page) {
  await page.addInitScript(
    (rule) => sessionStorage.setItem("createFlow.lastPublished", rule),
    JSON.stringify(RULE),
  );
  await page.goto("/create/completed", { waitUntil: "networkidle" });
  const button = page.getByRole("button", { name: "Share", exact: true });
  const more = page.getByRole("button", { name: "More options" });
  await expect(button.or(more).first()).toBeVisible();
  if (await more.isVisible()) {
    await more.click();
    await page.getByRole("menuitem", { name: "Share" }).click();
  } else await button.click();
}

type Action = "Send invitations" | "Turn on link";
/** Phones have room for the short name only. */
const BUTTON: Record<Action, RegExp> = {
  "Send invitations": /^(Send invitations|Invite)$/,
  "Turn on link": /^Turn on link$/,
};

/** Types an address, presses `action`, and asks for a login link. */
async function pressAndAskForLink(page: Page, action: Action) {
  await openShare(page);
  await people(page).fill(ADDRESS);
  if (action === "Turn on link") {
    await share(page).getByRole("button", { name: "Share by link" }).click();
    await share(page).getByRole("checkbox").check();
  }
  await share(page).getByRole("button", { name: BUTTON[action] }).click();
  const dialog = page.getByRole("dialog", { name: login.shareTitle });
  await dialog
    .getByRole("textbox", { name: login.emailLabel })
    .fill(SHARE.ownerEmail);
  await dialog.getByRole("button", { name: login.sendMagicLink }).click();
  await expect(page.getByText(login.successTitle)).toBeVisible();
}

const kept = (page: Page) =>
  page.evaluate(() => localStorage.getItem("createFlow.keptShare"));

for (const action of ["Send invitations", "Turn on link"] as const) {
  test(`${action} asks for a login and comes back to Share as it was`, async ({
    page,
    context,
  }) => {
    const { next, changes, logIn } = await serve(context);
    await pressAndAskForLink(page, action);
    expect(next).toEqual([OPEN_AGAIN]);

    logIn(SHARE.ownerEmail);
    const tab = await context.newPage();
    await tab.goto(next[0], { waitUntil: "networkidle" });
    await expect(people(tab)).toHaveValue(ADDRESS);
    if (action === "Turn on link") {
      await expect(share(tab).getByRole("checkbox")).toBeChecked();
    }
    await expect(tab).toHaveURL(/\/create\/completed$/);
    expect(await kept(tab)).toBeNull();

    // Neither tab repeats the change before somebody presses.
    await page.bringToFront();
    await page.waitForTimeout(500);
    expect(changes).toHaveLength(1);
    await tab.bringToFront();
    await share(tab).getByRole("button", { name: BUTTON[action] }).click();
    await expect.poll(() => changes.length).toBe(2);

    await tab.reload({ waitUntil: "networkidle" });
    await expect(share(tab)).toHaveCount(0);
    expect(changes).toHaveLength(2);
  });
}

test("another browser opens Share without the address", async ({
  page,
  context,
  browser,
}, testInfo) => {
  const { next } = await serve(context);
  await pressAndAskForLink(page, "Send invitations");

  const { baseURL, ignoreHTTPSErrors, viewport } = testInfo.project.use;
  const other = await browser.newContext({
    baseURL,
    ignoreHTTPSErrors,
    viewport,
  });
  try {
    const { changes, logIn } = await serve(other);
    logIn(SHARE.ownerEmail);
    const tab = await other.newPage();
    await tab.goto(next[0], { waitUntil: "networkidle" });
    await expect(people(tab)).toHaveValue("");
    expect(changes).toHaveLength(0);
  } finally {
    await other.close();
  }
});

test("another account finds nothing, and the address is deleted", async ({
  page,
  context,
}) => {
  const { next, logIn } = await serve(context);
  await pressAndAskForLink(page, "Send invitations");
  expect(await kept(page)).toContain(ADDRESS);

  logIn("kim@example.org");
  const tab = await context.newPage();
  await tab.goto(next[0]);
  await expect(tab).toHaveURL(/\/rules\/r0$/);
  await expect(share(tab)).toHaveCount(0);
  expect(await kept(tab)).toBeNull();
});

test("a reload does not lengthen the hour, and nobody has to press anything", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await serve(context);
  await pressAndAskForLink(page, "Send invitations");
  await page.clock.fastForward("10:00");
  await page.reload({ waitUntil: "networkidle" });
  await page.clock.fastForward("45:00");
  expect(await kept(page)).toContain(ADDRESS);
  await page.clock.fastForward("05:00");
  await expect.poll(() => kept(page)).toBeNull();
});

test("an hour later Share is empty, and the address is deleted", async ({
  page,
  context,
}) => {
  const { next, logIn } = await serve(context);
  await pressAndAskForLink(page, "Send invitations");
  await page.evaluate((hour) => {
    const key = "createFlow.keptShare";
    const share = JSON.parse(localStorage.getItem(key) ?? "null");
    share.keptAt -= hour;
    localStorage.setItem(key, JSON.stringify(share));
  }, HOUR_MS);

  logIn(SHARE.ownerEmail);
  const tab = await context.newPage();
  await tab.goto(next[0], { waitUntil: "networkidle" });
  await expect(people(tab)).toHaveValue("");
  expect(await kept(tab)).toBeNull();
});
