import { randomUUID } from "node:crypto";
import { expect, test, type Browser } from "@playwright/test";
import { LOGIN_LINKS_IP_PER_MINUTE } from "../../lib/server/loginLinkLimits";
import login from "../../messages/en/pages/login.json";

/**
 * Everybody in one room asks for a login link. Skipped unless E2E_SERVER_LOG
 * says the app under test writes its links to a log and mails nobody
 * (docs/testing-guide.md).
 */
test.skip(
  !process.env.E2E_SERVER_LOG?.trim(),
  "Needs an app that mails nobody",
);

const PEOPLE = 30;

async function openLogin(browser: Browser, network: string) {
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": network },
  });
  const page = await context.newPage();
  await page.goto("/login", { waitUntil: "networkidle" });
  const ask = async (email: string) => {
    await page.getByRole("textbox", { name: login.emailLabel }).fill(email);
    await page.getByRole("button", { name: login.sendMagicLink }).click();
  };
  return { context, page, ask };
}

test("thirty browsers on one network each get a link, and the last request a wait", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const mark = randomUUID().slice(0, 8);
  const network = `room-${mark}`;
  const address = (n: number) => `room-${mark}-${n}@example.org`;

  const visits = [];
  for (let n = 0; n < PEOPLE + 1; n += 1) {
    visits.push(await openLogin(browser, network));
  }
  const late = visits.pop()!;

  const started = Date.now();
  await Promise.all(visits.map(({ ask }, n) => ask(address(n))));
  for (const { page } of visits) {
    await expect(page.getByText(login.successTitle)).toBeVisible();
  }
  // Fill the minute from the same network.
  for (let n = PEOPLE; n < LOGIN_LINKS_IP_PER_MINUTE; n += 1) {
    const answer = await late.context.request.post(
      "/api/auth/magic-link/request",
      { data: { email: address(n) } },
    );
    expect(answer.status()).toBe(200);
  }

  await late.ask(address(LOGIN_LINKS_IP_PER_MINUTE));
  expect(Date.now() - started).toBeLessThan(60_000);
  const [words] = login.errors.networkFull.split("{seconds}");
  await expect(late.page.getByText(words!)).toBeVisible();
  await expect(late.page.getByRole("textbox")).toHaveValue(
    address(LOGIN_LINKS_IP_PER_MINUTE),
  );

  // The first person asks again within the minute: their own limit speaks.
  const again = await late.context.request.post(
    "/api/auth/magic-link/request",
    {
      data: { email: address(0) },
    },
  );
  expect(again.status()).toBe(429);
  expect((await again.json()).details).not.toHaveProperty("limit");

  for (const { context } of [...visits, late]) await context.close();
});
