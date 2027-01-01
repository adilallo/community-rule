import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient, type Prisma } from "@prisma/client";
import { hashSessionToken } from "../../lib/server/hash";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";
import { baseline, expectRuleTop, ruleTop } from "./helpers";

/**
 * One browser with an opened invitation and no login. Skipped unless
 * TEST_DATABASE_URL and SESSION_SECRET are the ones the app under test runs
 * with (docs/testing-guide.md). It adds rows and removes none.
 */
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const pepper = process.env.SESSION_SECRET?.trim() ?? "";
test.skip(!databaseUrl || !pepper, "Needs the app's own test database");

const prisma = new PrismaClient({
  datasourceUrl: databaseUrl || undefined,
  log: [],
});
// Refuses before a test writes anything.
test.beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));
test.afterAll(() => prisma.$disconnect());

const LOGIN = "Log in to CommunityRule";
const summary = "Neighbors who share one garden.";
const document = {
  sections: [
    {
      categoryName: "Values",
      entries: [{ title: "Care", body: "We look after the garden." }],
    },
  ],
};

let mark = "";
let reader = { id: "", email: "" };
let invitedId = "";
let otherId = "";
let ownId = "";

const inAnHour = () => new Date(Date.now() + 3_600_000);
/** On every Rule and draft the invitation was not for. */
const secret = () => `Unopened ${mark}`;
const invitedTitle = () => `Oak Garden ${mark}`;
const copyTitle = () => `Cedar Tenants ${mark}`;

test.beforeEach(async ({ page }) => {
  mark = randomUUID().slice(0, 8);
  // The limits are per network, and the tests share one.
  const part = () => Math.floor(Math.random() * 256);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.${part()}.${part()}.${part()}`,
  });
  const user = (name: string) =>
    prisma.user.create({ data: { email: `${name}-${mark}@example.org` } });
  const rule = async (userId: string, title: string) =>
    (
      await prisma.publishedRule.create({
        data: { userId, title, summary, document },
      })
    ).id;
  const owner = await user("owner");
  reader = await user("reader");
  invitedId = await rule(owner.id, invitedTitle());
  otherId = await rule(owner.id, secret());
  ownId = await rule(reader.id, secret());
  await prisma.ruleDraft.create({
    data: { userId: reader.id, payload: { title: secret() } },
  });
  await prisma.ruleStakeholder.create({
    data: {
      ruleId: otherId,
      email: reader.email,
      inviteTokenHash: hashSessionToken(randomUUID(), pepper),
      inviteExpiresAt: inAnHour(),
    },
  });

  const token = randomUUID();
  await prisma.ruleStakeholder.create({
    data: {
      ruleId: invitedId,
      email: reader.email,
      inviteTokenHash: hashSessionToken(token, pepper),
      inviteExpiresAt: inAnHour(),
    },
  });
  await page.goto(`/invite/confirm?token=${token}`);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(`**/invite/${invitedId}`);
  await page.waitForLoadState("networkidle");
});

const loginDialog = (page: Page) => page.getByRole("dialog", { name: LOGIN });

/** Presses until the page's scripts have arrived and `opens` answers. */
async function press(
  page: Page,
  name: string | RegExp,
  opens: () => Promise<void>,
) {
  await expect(async () => {
    await page.getByRole("button", { name }).first().click();
    await opens();
  }).toPass();
}

async function makeCopy(page: Page, logo?: string) {
  const dialog = page.getByRole("dialog");
  await press(page, /^Make a copy/, () =>
    expect(dialog).toBeVisible({ timeout: 2000 }),
  );
  const name = dialog.getByLabel("What is your community called?");
  await name.fill(copyTitle());
  if (logo) {
    await dialog.locator('input[type="file"]').setInputFiles(logo);
    await name.press("Enter");
  } else {
    await dialog.getByRole("button", { name: "Make a copy" }).click();
  }
  await page.waitForURL("**/create/completed?copied=1");
  await expect(page.getByText(copyTitle()).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function downloaded(page: Page, start: () => Promise<void>) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    start(),
  ]);
  return {
    name: download.suggestedFilename(),
    content: (await readFile(await download.path())).toString("latin1"),
  };
}

/** The account has a draft, so a link that carries one asks which to keep. */
async function followLoginLink(
  tab: Page,
  nextPath: string,
  draftPayload?: Prisma.InputJsonObject,
) {
  const token = randomUUID();
  await prisma.magicLinkToken.create({
    data: {
      email: reader.email,
      nextPath,
      draftPayload,
      tokenHash: hashSessionToken(token, pepper),
      expiresAt: inAnHour(),
    },
  });
  await tab.goto(`/login/confirm?token=${token}`);
  await tab
    .getByRole("button", {
      name: draftPayload ? "Use the draft from the link" : "Continue",
    })
    .click();
  await tab.waitForURL((url) => url.pathname === nextPath.split("?")[0]);
  await tab.waitForLoadState("networkidle");
}

/** Sends the open form, with no mail, and follows the link it asked for in `tab`. */
async function logInFromDialog(page: Page, tab = page) {
  const asked = page.waitForRequest("**/api/auth/magic-link/request");
  await page.route("**/api/auth/magic-link/request", (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  await loginDialog(page)
    .getByRole("button", { name: "Send login link" })
    .click();
  const { email, next, draft } = (await asked).postDataJSON() as {
    email: string;
    next: string;
    draft?: Prisma.InputJsonObject;
  };
  expect(email).toBe(reader.email);
  await followLoginLink(tab, next, draft);
}

test("the Rule, Print, Download PDF and Make a copy work without a login", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: new RegExp(invitedTitle()) }).first(),
  ).toBeVisible();
  await expect(page.getByText("We look after the garden.")).toBeVisible();
  await expect(page.getByText(summary)).toHaveCSS("font-size", "16px");

  const pdf = await downloaded(page, () =>
    page.getByRole("button", { name: "Download PDF" }).click(),
  );
  expect(pdf.name).toBe(`${invitedTitle()} Rule.pdf`);
  expect(pdf.content).toMatch(/^%PDF-/);

  await page.context().addInitScript(() => {
    window.print = () => {};
  });
  const [sheet] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: "Print" }).click(),
  ]);
  await expect(sheet.getByText("We look after the garden.")).toBeAttached();
  await sheet.close();

  await makeCopy(page);
  await expect(loginDialog(page)).toBeHidden();
});

test("the top stands as on every finished Rule, with the notice and without", async ({
  page,
}) => {
  const windows = [
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 800],
  ];
  const download = page.getByRole("button", { name: "Download PDF" });
  const print = page.getByRole("button", { name: "Print", exact: true });
  for (const hasNotice of [true, false]) {
    if (!hasNotice)
      await page.getByRole("button", { name: "Close this message" }).click();
    for (const [width, height] of windows) {
      await page.setViewportSize({ width, height });
      await expectRuleTop(page, width, {
        above: hasNotice && width >= 1024 ? 40 : 32,
      });
      const { status } = await ruleTop(page);
      await expect(download).toHaveCount(1);
      const button = (await download.boundingBox())!;
      const next = (await print.boundingBox())!;
      expect(next.y).toBeCloseTo(button.y, 0);
      expect(next.x - button.x - button.width).toBeCloseTo(12, 0);
      const lastSection = await page
        .locator("[data-name=Section]")
        .last()
        .boundingBox();
      const above =
        width < 1024 ? lastSection!.y + lastSection!.height : status!.bottom;
      expect(button.y - above, `above Download PDF at ${width}`).toBeCloseTo(
        24,
        0,
      );
    }
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  const before = await ruleTop(page);
  await page
    .getByRole("button", { name: /^Make a copy/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await ruleTop(page)).toEqual(before);
});

test("a logo picked for the copy shows on it without a login", async ({
  page,
}) => {
  // Pressed at once: the copy waits for the logo.
  await makeCopy(page, "public/assets/marketing/avatar-1.png");
  const { id } = await prisma.upload.findFirstOrThrow({
    where: { rule: { title: copyTitle(), userId: reader.id } },
  });
  const logo = page
    .locator(`img[src*="${id}"]`)
    .filter({ visible: true })
    .first();
  await expect(logo).toBeVisible();
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(loginDialog(page)).toBeHidden();
});

test("Profile asks for a login and sends no Rule names to the browser", async ({
  page,
}) => {
  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    if (/font|image|script|stylesheet/.test(response.request().resourceType()))
      return;
    bodies.push(response.text().catch(() => ""));
  });
  await page.goto("/profile", { waitUntil: "networkidle" });
  await expect(loginDialog(page).getByRole("textbox")).toHaveValue(
    reader.email,
  );
  const received = (await Promise.all(bodies)).join("\n");
  expect(received).toContain(reader.email);
  expect(received).not.toContain(secret());
  expect(received).not.toContain(invitedTitle());
  expect(
    await page.evaluate(() =>
      JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
    ),
  ).not.toContain(reader.email);

  await logInFromDialog(page);
  await expect(page.getByText(secret()).first()).toBeVisible();
  await expect(loginDialog(page)).toBeHidden();
});

test("the routes for other Rules and for the account refuse", async ({
  page,
}) => {
  const change = { title: "Changed", summary: null, document };
  const requests: [string, string, unknown?][] = [
    ["GET", "/api/rules/me"],
    ["GET", `/api/rules/${otherId}`],
    ["GET", `/api/rules/${ownId}`],
    ["PATCH", `/api/rules/${ownId}`, change],
    ["DELETE", `/api/rules/${ownId}`],
    ["POST", `/api/rules/${otherId}/make-copy`, { title: "Changed" }],
    ["POST", `/api/rules/${ownId}/duplicate`],
    ["GET", `/api/rules/${ownId}/share`],
    ["GET", `/api/rules/${ownId}/stakeholders`],
    ["PATCH", `/api/rules/${invitedId}`, change],
    ["GET", "/api/drafts/me"],
    ["PUT", "/api/drafts/me", { payload: { title: "Changed" } }],
    ["DELETE", "/api/drafts/me"],
    [
      "POST",
      "/api/user/email-change/request",
      { newEmail: `new-${mark}@example.org` },
    ],
    ["DELETE", "/api/user/me"],
  ];
  const answers = await page.evaluate(
    (all) =>
      Promise.all(
        all.map(async ([method, url, body]) => {
          const response = await fetch(url as string, {
            method: method as string,
            headers: { "Content-Type": "application/json" },
            body: body ? JSON.stringify(body) : undefined,
          });
          return {
            route: `${method} ${url}`,
            status: response.status,
            body: await response.text(),
          };
        }),
      ),
    requests,
  );
  for (const { route, status, body } of answers) {
    expect.soft([401, 403], route).toContain(status);
    expect.soft(body, route).not.toContain(mark);
  }
  expect(await prisma.publishedRule.count({ where: { title: secret() } })).toBe(
    2,
  );
  expect(await prisma.user.count({ where: { id: reader.id } })).toBe(1);
});

test("Edit on the new copy asks for a login, and then opens the copy", async ({
  page,
}) => {
  await makeCopy(page);
  for (const name of ["Invite your members", "Edit"]) {
    await press(page, new RegExp(`^${name}$`), () =>
      expect(loginDialog(page)).toBeVisible({ timeout: 5000 }),
    );
    await expect(loginDialog(page).getByRole("textbox")).toHaveValue(
      reader.email,
    );
    if (name === "Edit") break;
    await page.keyboard.press("Escape");
    await expect(loginDialog(page)).toBeHidden();
    expect(new URL(page.url()).pathname).toBe("/create/completed");
  }

  await logInFromDialog(page);
  await expect(page.getByText(copyTitle()).first()).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.waitForURL("**/create/edit-rule");
  await expect(page.getByText(copyTitle()).first()).toBeVisible();
  await expect(loginDialog(page)).toBeHidden();
});

for (const { what, where } of [
  { what: "a copy", where: "the same tab" },
  { what: "their own Rule", where: "a new tab" },
]) {
  test(`${what} is saved after a login in ${where} when the page took its owner for a guest`, async ({
    page,
  }) => {
    const rules = () =>
      prisma.publishedRule.findMany({
        where: { title: { startsWith: copyTitle() } },
        select: { id: true, title: true },
      });
    if (what === "a copy") {
      await makeCopy(page);
    } else {
      await prisma.publishedRule.create({
        data: { userId: reader.id, title: copyTitle(), document },
      });
    }
    const [{ id }] = await rules();
    await followLoginLink(page, `/create/completed?ruleId=${id}`);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.waitForURL("**/create/edit-rule");
    await page.waitForLoadState("networkidle");

    const saveButton = (tab: Page) =>
      tab.getByRole("button", { name: "Save changes" });
    let refused = 0;
    await page.route("**/api/auth/session", (route) => {
      refused += 1;
      return route.abort();
    });
    await page.reload({ waitUntil: "networkidle" });
    await expect(saveButton(page)).toBeEnabled();
    expect(refused).toBeGreaterThan(0);
    await page.unroute("**/api/auth/session");

    const changed = `${copyTitle()} changed`;
    const dialog = page.getByRole("dialog");
    await page.getByRole("button", { name: `Edit ${copyTitle()}` }).click();
    await dialog.getByRole("textbox").fill(changed);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();

    await page.context().clearCookies();
    for (let time = 0; time < 2; time += 1) {
      await saveButton(page).click();
      await expect(loginDialog(page)).toBeVisible();
      expect(await rules()).toEqual([{ id, title: copyTitle() }]);
      if (time === 1) break;
      await page.keyboard.press("Escape");
      await expect(loginDialog(page)).toBeHidden();
      await expect(page.getByText(changed).first()).toBeVisible();
    }

    await loginDialog(page).getByRole("textbox").fill(reader.email);
    const tab = where === "a new tab" ? await page.context().newPage() : page;
    await logInFromDialog(page, tab);
    await expect(tab.getByText(changed).first()).toBeVisible();
    await saveButton(tab).click();
    await tab.waitForURL("**/create/completed**");
    expect(await rules()).toEqual([{ id, title: changed }]);
  });
}

test("the logo's words stand on the line of the buttons' words", async ({
  page,
}) => {
  const bar = page.getByRole("banner");
  for (const [width, words] of [
    [390, ["Profile"]],
    [640, ["Make a copy", "Profile"]],
    [1280, ["Make a copy", "Profile"]],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    const logoLine = await baseline(bar.getByText("CommunityRule"));
    for (const word of words) {
      const line = await baseline(bar.getByText(word, { exact: true }));
      expect
        .soft(Math.abs(line - logoLine), `${word} at ${width}`)
        .toBeLessThan(1);
    }
  }
});
