import { readFileSync } from "node:fs";
import {
  expect,
  test,
  type Browser,
  type Page,
  type ViewportSize,
} from "@playwright/test";
import logoWords from "../../messages/en/components/logoUpload.json";
import confirmStakeholders from "../../messages/en/create/reviewAndComplete/confirmStakeholders.json";

/**
 * A guest's logo from the upload in one browser to the finished Rule in
 * another, and a logo that was deleted before the Rule was finished. It sends
 * a real link and creates an account, so it needs a local server on a
 * throwaway database, with `UPLOAD_ROOT` set and its output in
 * E2E_SERVER_LOG (docs/testing-guide.md).
 */
const serverLog = process.env.E2E_SERVER_LOG?.trim() ?? "";
test.skip(serverLog === "", "needs E2E_SERVER_LOG (docs/testing-guide.md)");

const DRAFT = {
  title: "Juniper Street Food Share",
  communityContext: "We share meals on Sundays.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We waste nothing.", signals: "Full bins." },
  },
};
const PICTURE = "public/assets/marketing/avatar-1.png";

/** Never put the result in a test title or an assertion message: it logs a person in. */
async function readLinkFor(email: string): Promise<string> {
  let link = "";
  await expect
    .poll(() => {
      const line = readFileSync(serverLog, "utf8")
        .split("\n")
        .filter((entry) => entry.includes(` link for ${email}: `))
        .at(-1);
      link = line?.split(`${email}: `)[1]?.trim() ?? "";
      return link.length > 0;
    })
    .toBe(true);
  return link;
}

async function expectLogo(page: Page, address: string) {
  const logo = page.locator(`img[src*="${address}"]`).first();
  await expect(logo).toBeVisible();
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

/** Where the file is closed, its letter stands in and nothing looks broken. */
async function expectNoLogo(page: Page, address: string) {
  await page.waitForLoadState("networkidle");
  await expect(page.locator(`img[src*="${address}"]:visible`)).toHaveCount(0);
  await expect(
    page.locator("svg:visible text", { hasText: /^J$/ }).first(),
  ).toBeAttached();
}

async function openBrowser(browser: Browser, viewport: ViewportSize) {
  const part = () => Math.floor(Math.random() * 256);
  const context = await browser.newContext({
    viewport,
    // The limits are per network.
    extraHTTPHeaders: { "x-forwarded-for": `10.${part()}.${part()}.${part()}` },
  });
  return context.newPage();
}

/** Starts a draft and gives it a logo. Answers with the file's address. */
async function addLogo(page: Page): Promise<string> {
  await page.goto("/create/informational", { waitUntil: "networkidle" });
  await page.evaluate(
    (draft) => localStorage.setItem("create-flow-anonymous", draft),
    JSON.stringify(DRAFT),
  );
  await page.goto("/create/community-upload", { waitUntil: "networkidle" });
  await page.locator('input[type="file"]').setInputFiles(PICTURE);
  let address = "";
  await expect
    .poll(async () => {
      address = await logoInDraft(page);
      return address;
    })
    .toMatch(/^\/api\/uploads\/[\w-]+$/);
  return address;
}

async function finish(page: Page) {
  await page.goto("/create/confirm-stakeholders", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: confirmStakeholders.finishWithoutInviting })
    .first()
    .click();
  await page.waitForURL(/\/create\/completed/);
}

const logoInDraft = (page: Page): Promise<string> =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("create-flow-anonymous") ?? "{}")
        .communityAvatarUrl ?? "",
  );

const statusOf = (page: Page, address: string) =>
  page.evaluate(async (url) => (await fetch(url)).status, address);

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`a guest's logo is there in the browser that opens the save link, at ${viewport.width}`, async ({
    browser,
  }) => {
    test.slow();
    const first = await openBrowser(browser, viewport);
    const second = await openBrowser(browser, viewport);
    const stranger = await openBrowser(browser, viewport);
    try {
      const address = await addLogo(first);

      const email = `logo-${viewport.width}-${Date.now()}@example.org`;
      await first.goto("/create/community-save", { waitUntil: "networkidle" });
      await first.locator('input[type="email"]').fill(email);
      await first.getByRole("button", { name: "Send the link" }).click();
      await expect(
        first.getByRole("heading", { name: "Here is your community" }),
      ).toBeVisible();
      await expectLogo(first, address);

      await stranger.goto("/");
      expect(await statusOf(stranger, address)).toBe(404);

      await second.goto(await readLinkFor(email));
      await second
        .getByRole("button", { name: "Continue", exact: true })
        .click();
      await expect(
        second.getByRole("heading", { name: "Here is your community" }),
      ).toBeVisible();
      await expect(second).toHaveURL(/\/create\/review$/);
      await expectLogo(second, address);
      expect(await statusOf(stranger, address)).toBe(404);

      await second.goto("/create/final-review", { waitUntil: "networkidle" });
      await expectLogo(second, address);

      await finish(second);
      await expectLogo(second, address);
      expect(await statusOf(stranger, address)).toBe(404);

      // The first browser is still logged out, so the file is no longer its own.
      await first.goto("/create/community-upload", {
        waitUntil: "networkidle",
      });
      await expect(
        first.getByRole("button", { name: "Upload", exact: true }),
      ).toBeVisible();
      await expect(first.locator(`img[src*="${address}"]`)).toHaveCount(0);
      await first
        .getByRole("button", { name: "Continue", exact: true })
        .click();
      await expect(first).not.toHaveURL(/community-upload/);
      expect(await logoInDraft(first)).toBe(address);
      for (const step of ["review", "final-review"]) {
        await first.goto(`/create/${step}`);
        await expectNoLogo(first, address);
      }
      await finish(first);
      await expectNoLogo(first, address);
      await first.getByRole("button", { name: "Export" }).press("Enter");
      const [pdf] = await Promise.all([
        first.waitForEvent("download"),
        first.getByRole("menuitem", { name: "PDF" }).press("Enter"),
      ]);
      expect(await pdf.failure()).toBeNull();
    } finally {
      for (const page of [first, second, stranger]) {
        await page.context().close();
      }
    }
  });

  test(`a deleted logo is asked for again and the Rule is saved without it, at ${viewport.width}`, async ({
    browser,
  }) => {
    test.slow();
    const page = await openBrowser(browser, viewport);
    try {
      const address = await addLogo(page);
      // A file goes with its Rule, and this draft still names it.
      const deleted = await page.evaluate(async (communityAvatarUrl) => {
        const saved = await fetch("/api/rules", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Juniper Street Food Share",
            summary: null,
            document: { sections: [], communityAvatarUrl },
          }),
        });
        const { rule } = await saved.json();
        const gone = await fetch(`/api/rules/${rule.id}`, { method: "DELETE" });
        return [saved.status, gone.status];
      }, address);
      expect(deleted).toEqual([200, 200]);
      expect(await statusOf(page, address)).toBe(404);
      // One Rule a minute for each browser, and that was the first.
      await page.context().clearCookies({ name: "cr_anon_pub" });

      await page.goto("/create/community-upload", {
        waitUntil: "networkidle",
      });
      const upload = page.getByRole("button", {
        name: logoWords.upload,
        exact: true,
      });
      await expect(upload).toBeEnabled();
      await expect(upload).toHaveAccessibleDescription(logoWords.gone);
      const line = await upload.getAttribute("aria-describedby");
      await expect(page.locator(`[id="${line}"]`)).toBeInViewport();
      await expect(page.locator(`img[src*="${address}"]`)).toHaveCount(0);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await expect(page).not.toHaveURL(/community-upload/);
      expect(await logoInDraft(page)).toBe(address);

      await finish(page);
      await expectNoLogo(page, address);
      const stored = await page.evaluate(async () => {
        const { id } = JSON.parse(
          sessionStorage.getItem("createFlow.lastPublished") ?? "{}",
        );
        const response = await fetch(`/api/rules/${id}`);
        return (await response.json()).rule.document;
      });
      expect(stored).toHaveProperty("sections");
      expect(stored).not.toHaveProperty("communityAvatarUrl");
    } finally {
      await page.context().close();
    }
  });
}
