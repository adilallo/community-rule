import { expect, test, type Page, type Route } from "@playwright/test";

const EMAIL = "ana@example.org";

/** Every request is answered here, so no mail goes out. */
async function openMessage(page: Page, email = EMAIL) {
  const server: { sent: number; answer: Parameters<Route["fulfill"]>[0] } = {
    sent: 0,
    answer: { json: { ok: true } },
  };
  await page.clock.install();
  await page.route("**/api/auth/magic-link/request", async (route) => {
    server.sent += 1;
    await route.fulfill(server.answer);
  });
  await page.addInitScript(() => {
    if (!localStorage.getItem("create-flow-anonymous"))
      localStorage.setItem(
        "create-flow-anonymous",
        JSON.stringify({ title: "Fern Street Garden" }),
      );
  });
  await page.goto("/create/community-save", { waitUntil: "networkidle" });
  await page.getByRole("textbox").first().fill(email);
  await page.getByRole("textbox").first().press("Enter");
  const toast = page
    .getByRole("alert")
    .filter({ has: page.getByRole("button", { name: "Close" }) });
  await expect(toast).toContainText("Check your email");
  // Halfway through its rise a height reads as 93.99996948242188.
  await toast.evaluate((el) =>
    Promise.all(el.getAnimations().map((rise) => rise.finished)),
  );
  return { server, toast };
}

test("offers the link after half a minute and sends once", async ({ page }) => {
  const { server, toast } = await openMessage(page);
  await expect(
    toast.getByText(`A link is on its way to ${EMAIL}.`, { exact: true }),
  ).toBeVisible();
  const again = toast.getByRole("button", { name: "send it again" });
  const close = toast.getByRole("button", { name: "Close" });
  const height = async () => (await toast.boundingBox())!.height;
  const first = await height();
  await expect(toast).toHaveCSS("background-color", "rgb(48, 48, 48)");

  await page.clock.runFor(25_000);
  await expect(again).toHaveCount(0);
  await page.clock.runFor(6_000);
  await expect(again).toBeVisible();
  expect(await height()).toBe(first);

  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/auth/magic-link/request", async (route) => {
    await held;
    await route.fallback();
  });
  await again.focus();
  await again.evaluate((link: HTMLElement) => {
    link.click();
    link.click();
  });
  await expect(toast).toContainText("Sending it again to");
  await expect(again).toHaveCount(0);
  await expect(close).toBeFocused();
  expect(await height()).toBe(first);

  answer();
  await expect(toast).toContainText("Sent again");
  expect(server.sent).toBe(2);
  expect(await height()).toBe(first);

  await page.clock.runFor(30_500);
  await expect(toast).toContainText("Still nothing at");
  await expect(again).toHaveCount(0);
  expect(await height()).toBe(first);

  // Two live regions around one message read it out twice.
  expect(
    await toast.evaluate((el) => {
      let count = 0;
      for (let at: Element | null = el; at; at = at.parentElement)
        if (at.matches("[aria-live], [role=status], [role=alert]")) count += 1;
      return count;
    }),
  ).toBe(1);

  await close.click();
  await expect(toast).toHaveCount(0);
});

test("says when it did not send, and offers it again when it was too soon", async ({
  page,
}) => {
  const { server, toast } = await openMessage(page);
  const height = async () => (await toast.boundingBox())!.height;
  const first = await height();
  const card = page.getByRole("heading", { name: "Fern Street Garden" });
  const cardTop = async () => (await card.boundingBox())!.y;
  await page.clock.runFor(30_500);
  await expect(toast).toContainText("Check your email");
  const cardAt = await cardTop();

  server.answer = {
    status: 429,
    json: {
      error: { code: "rate_limited", message: "Too many requests" },
      details: { retryAfterMs: 12_000 },
    },
  };
  const again = toast.getByRole("button", { name: "send it again" });
  await again.click();
  await expect(toast).toContainText(`A link is on its way to ${EMAIL}.`);
  await expect(toast).not.toContainText("The email did not send");
  await page.clock.runFor(12_500);
  await expect(again).toBeVisible();

  server.answer = { status: 502, json: { error: { code: "mail_failed" } } };
  await again.click();
  await expect(toast).toContainText("The email did not send");
  // A phone keeps no empty line, and this message is one line shorter there.
  const onPhone = page.viewportSize()!.width < 640;
  expect(await height()).toBe(onPhone ? 80 : first);
  expect(Math.abs((await cardTop()) - cardAt)).toBeLessThanOrEqual(1);
  server.answer = { json: { ok: true } };
  await toast.getByRole("button", { name: "try again" }).click();
  await expect(toast).toContainText("Sent again");
});

for (const width of [640, 768, 1024, 1280]) {
  test(`keeps one height with a long address at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const { server, toast } = await openMessage(
      page,
      "the-whole-fern-street-community-garden-committee@mail.fernstreetgarden.example.org",
    );
    const first = (await toast.boundingBox())!.height;
    const expectSame = async (words: string) => {
      await expect(toast).toContainText(words);
      expect((await toast.boundingBox())!.height).toBe(first);
      const text = toast.locator("p").last();
      await expect(text).toHaveCSS("font-size", "16px");
      expect((await text.boundingBox())!.width).toBeLessThanOrEqual(700);
    };
    await expectSame("Check your email");
    await page.clock.runFor(30_500);
    await expectSame("send it again");

    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    await page.route("**/api/auth/magic-link/request", async (route) => {
      await held;
      await route.fallback();
    });
    server.answer = { status: 502, json: { error: { code: "mail_failed" } } };
    await toast.getByRole("button", { name: "send it again" }).click();
    await expectSame("Sending it again to");
    answer();
    await expectSame("The email did not send");

    server.answer = { json: { ok: true } };
    await toast.getByRole("button", { name: "try again" }).click();
    await expectSame("Sent again");
    await page.clock.runFor(30_500);
    await expectSame("Still nothing at");
  });
}

test("has no empty line at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { toast } = await openMessage(page, "alma@fernstreet.example.org");
  await expect(toast).toContainText("Check your email");
  expect((await toast.boundingBox())!.height).toBe(94);
});

test("is gone once the person leaves the card", async ({ page }) => {
  const { toast } = await openMessage(page);
  await page.goBack();
  await expect(page).toHaveURL(/community-save/);
  await expect(toast).toHaveCount(0);
});
