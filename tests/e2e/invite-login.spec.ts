import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import inviteCopy from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";
import loginCopy from "../../messages/en/pages/login.json";
import upload from "../../messages/en/create/community/communityUpload.json";
import {
  confirmLink,
  readLinkFor,
  serverLog,
  stageLogo,
  testWithStoredFiles,
} from "./helpers";

const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We grow food together.",
};

const addressBox = (page: Page) =>
  page.getByRole("textbox", { name: inviteCopy.emailLabel });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function openWithDraft(page: Page, path: string, draft: object) {
  await page.addInitScript((seed) => {
    if (window.sessionStorage.getItem("e2e-draft-seeded")) return;
    window.sessionStorage.setItem("e2e-draft-seeded", "1");
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(seed));
    window.localStorage.setItem("create-flow-anonymous-rev", "1");
  }, draft);
  await page.goto(path, { waitUntil: "networkidle" });
}

async function openInviteStep(page: Page) {
  await openWithDraft(page, "/create/confirm-stakeholders", DRAFT);
  await expect(addressBox(page)).toBeVisible();
}

async function askForLink(page: Page, email: string) {
  const login = page.getByRole("dialog", { name: loginCopy.inviteTitle });
  await login.locator('input[type="email"]').fill(email);
  await login.getByRole("button", { name: loginCopy.sendMagicLink }).click();
  await expect(
    page.getByRole("dialog", { name: loginCopy.successTitle }),
  ).toBeVisible();
}

for (const view of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test.describe(`inviting without a login at ${view.width}`, () => {
    test.use({ viewport: view });

    test("a wrong address left in the box asks for no login", async ({
      page,
    }) => {
      await openInviteStep(page);
      await addressBox(page).fill("sam at example");
      await button(page, inviteCopy.sendInvitations).click();
      await expect(page.getByText(inviteCopy.invalidEmail)).toBeVisible();
      await expect(addressBox(page)).toHaveValue("sam at example");
      await expect(addressBox(page)).toBeFocused();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("Finish without inviting needs no login and sends nothing", async ({
      page,
    }) => {
      let sent: { stakeholderEmails?: string[] } | undefined;
      await page.route("**/api/rules", (route) => {
        sent = route.request().postDataJSON();
        return route.fulfill({ status: 500, json: {} });
      });
      await openInviteStep(page);
      await addressBox(page).fill("sam@example.org");
      await button(page, inviteCopy.finishWithoutInviting).click();
      await expect.poll(() => sent).toBeTruthy();
      expect(sent?.stakeholderEmails).toBeUndefined();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  });
}

/** Sends real mail to the local log, so only on a throwaway local server. */
test.describe("inviting with a login by email", () => {
  test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

  test("two addresses, one of them not added yet, are invited after the login without a second press", async ({
    page,
  }, testInfo) => {
    const stamp = `${testInfo.project.name}-${Date.now()}`.toLowerCase();
    const [added, typed, email] = ["ana", "sam", "maya"].map(
      (name) => `${name}-${stamp}@example.org`,
    );
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${stamp}` });
    await openInviteStep(page);
    await addressBox(page).fill(added);
    await button(page, inviteCopy.add).click();
    await expect(page.getByText(added)).toBeVisible();
    await addressBox(page).fill(typed);
    await button(page, inviteCopy.sendInvitations).click();

    await askForLink(page, email);

    let invited: string[] | undefined;
    page.on("request", (request) => {
      if (request.method() !== "POST") return;
      if (!request.url().endsWith("/api/rules")) return;
      invited = request.postDataJSON().stakeholderEmails;
    });
    await confirmLink(page, await readLinkFor(email));
    await expect(button(page, inviteCopy.done)).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(inviteCopy.onTheirWay)).toBeVisible();
    expect(invited).toEqual([typed, added]);
    await readLinkFor(added);
    await readLinkFor(typed);
  });

  test("a person another tab adds before the link is asked for is not invited without a new press", async ({
    page,
    context,
  }, testInfo) => {
    const stamp = `${testInfo.project.name}-${Date.now()}`.toLowerCase();
    const [added, typed, late, email] = [
      "ana-2",
      "sam-2",
      "kim-2",
      "maya-2",
    ].map((name) => `${name}-${stamp}@example.org`);
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-t-${stamp}` });
    await openInviteStep(page);
    await addressBox(page).fill(added);
    await button(page, inviteCopy.add).click();
    await expect(page.getByText(added)).toBeVisible();
    await addressBox(page).fill(typed);
    await button(page, inviteCopy.sendInvitations).click();
    await expect(
      page.getByRole("dialog", { name: loginCopy.inviteTitle }),
    ).toBeVisible();

    const other = await context.newPage();
    await other.goto("/create/confirm-stakeholders", {
      waitUntil: "networkidle",
    });
    await expect(other.getByText(typed)).toBeVisible();
    await addressBox(other).fill(late);
    await button(other, inviteCopy.add).click();
    await expect(other.getByText(late)).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.localStorage.getItem("create-flow-anonymous"),
        ),
      )
      .toContain(late);
    await other.close();

    await askForLink(page, email);
    const published: string[][] = [];
    page.on("request", (request) => {
      if (request.method() !== "POST") return;
      if (!request.url().endsWith("/api/rules")) return;
      published.push(request.postDataJSON().stakeholderEmails);
    });
    await confirmLink(page, await readLinkFor(email));
    await expect(page).toHaveURL(/\/create\/confirm-stakeholders$/);
    for (const person of [added, typed, late]) {
      await expect(page.getByText(person)).toBeVisible();
    }
    const send = button(page, inviteCopy.sendInvitations);
    await expect(send).toBeEnabled();
    await page.waitForLoadState("networkidle");
    expect(published).toEqual([]);
    const log = readFileSync(serverLog, "utf8");
    expect(
      [added, typed, late].filter((person) => log.includes(` for ${person}: `)),
    ).toEqual([]);

    await send.click();
    await expect(button(page, inviteCopy.done)).toBeVisible({
      timeout: 20_000,
    });
    expect(published).toEqual([[late, typed, added]]);
    await readLinkFor(late);
  });

  testWithStoredFiles(
    "a changed value and a logo waiting for the login need no second press",
    async ({ page }, testInfo) => {
      const stamp = `${testInfo.project.name}-${Date.now()}`.toLowerCase();
      const [sam, email] = ["sam-logo", "maya-logo"].map(
        (name) => `${name}-${stamp}@example.org`,
      );
      const meaning = "We leave the last beds for whoever comes late.";
      await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-l-${stamp}` });
      await openWithDraft(page, "/create/core-values", {
        ...DRAFT,
        selectedCoreValueIds: ["ecology"],
        coreValuesChipsSnapshot: [
          { id: "ecology", label: "Ecology", state: "selected" },
        ],
        coreValueDetailsByChipId: {
          ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
        },
      });
      await page
        .getByRole("main")
        .getByRole("button", { name: /^Ecology/ })
        .first()
        .click();
      const value = page.getByRole("dialog");
      await value
        .getByRole("button", {
          name: "What does this value mean to your community?",
        })
        .click();
      await value.getByRole("textbox").fill(meaning);
      await button(page, "Save").click();
      await expect(value.getByText(meaning)).toBeVisible();
      await button(page, "Save").click();
      await expect(value).toHaveCount(0);

      await stageLogo(page);
      await page.goto("/create/community-upload", { waitUntil: "networkidle" });
      await expect(
        page.getByRole("img", { name: upload.previewAlt }),
      ).toBeVisible();

      await page.goto("/create/confirm-stakeholders", {
        waitUntil: "networkidle",
      });
      await addressBox(page).fill(sam);
      await button(page, inviteCopy.sendInvitations).click();
      await askForLink(page, email);

      const published: string[] = [];
      page.on("request", (request) => {
        if (request.method() !== "POST") return;
        if (!request.url().endsWith("/api/rules")) return;
        published.push(request.postData() ?? "");
      });
      await confirmLink(page, await readLinkFor(email));
      await expect(button(page, inviteCopy.done)).toBeVisible({
        timeout: 20_000,
      });
      expect(published).toHaveLength(1);
      expect(JSON.parse(published[0]).stakeholderEmails).toEqual([sam]);
      expect(published[0]).toContain(meaning);
      expect(published[0]).toContain("/api/uploads/");
      await readLinkFor(sam);
    },
  );
});
