import { readFileSync } from "node:fs";
import { expect, Locator, Page, Route, test } from "@playwright/test";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

async function stubMutating(route: Route): Promise<void> {
  if (MUTATING.has(route.request().method())) {
    await route.fulfill({ status: 204, body: "" });
    return;
  }
  await route.continue();
}

/** Staging runs must not email inboxes, mutate live Rules or add to the totals. */
export async function stubDestructiveApis(page: Page): Promise<void> {
  await page.route("**/api/workshop-signup", stubMutating);
  await page.route("**/api/organizer-inquiry", stubMutating);
  await page.route("**/api/auth/magic-link/request", stubMutating);
  await page.route("**/api/rules**", stubMutating);
  await page.route("**/api/create-flow/started", stubMutating);
}

export async function findVisibleButton(
  page: Page,
  text: string,
): Promise<Locator> {
  const buttons = page.locator(`button:has-text("${text}")`);
  const buttonCount = await buttons.count();

  for (let i = 0; i < buttonCount; i++) {
    const button = buttons.nth(i);
    if (await button.isVisible()) {
      return button;
    }
  }

  throw new Error(`No visible button with text "${text}" found`);
}

export async function findVisibleElement(
  page: Page,
  selector: string,
): Promise<Locator> {
  const elements = page.locator(selector);
  const elementCount = await elements.count();

  for (let i = 0; i < elementCount; i++) {
    const element = elements.nth(i);
    if (await element.isVisible()) {
      return element;
    }
  }

  throw new Error(`No visible element with selector "${selector}" found`);
}

/** The sizes are in px, so a larger root size alone changes nothing. */
export async function doubleText(within: Locator) {
  await within.evaluate((root) => {
    const sizes = [...root.querySelectorAll<HTMLElement>("*")].map(
      (element) => {
        const { fontSize, lineHeight } = getComputedStyle(element);
        return { element, fontSize, lineHeight };
      },
    );
    for (const { element, fontSize, lineHeight } of sizes) {
      element.style.fontSize = `calc(${fontSize} * 2)`;
      if (lineHeight !== "normal")
        element.style.lineHeight = `calc(${lineHeight} * 2)`;
    }
  });
}

/** Back on an open dialog. Its history entry comes back a frame after a step back. */
export async function goBackInDialog(page: Page) {
  await page.waitForFunction(() => window.history.state?.createFlowDialog);
  await page.goBack();
}

/**
 * Notes where an element starts in each frame the browser paints. A plain read,
 * also one just after the paint, can fall between a change and its correction
 * in the same frame, which nobody sees. An intersection observer measures as
 * the last step before the paint.
 *
 * @param mayBeMissing Leaves out frames without the element. Otherwise one such
 * frame makes the returned function throw.
 * @returns A function that waits half a second more and gives every top.
 */
export async function recordPaintedTops(
  page: Page,
  selector: string,
  { mayBeMissing = false } = {},
): Promise<() => Promise<number[]>> {
  const recorder = await page.evaluateHandle((target) => {
    const record = { tops: [] as number[], missing: 0, stop: () => {} };
    const onFrame = () => {
      const element = document.querySelector(target);
      const beforePaint = new IntersectionObserver(([entry]) => {
        const { top, height } = entry!.boundingClientRect;
        // An element that has just left the page measures 0 by 0.
        if (height) record.tops.push(top);
        else record.missing += 1;
        beforePaint.disconnect();
      });
      if (element) beforePaint.observe(element);
      else record.missing += 1;
      const frame = requestAnimationFrame(onFrame);
      record.stop = () => cancelAnimationFrame(frame);
    };
    onFrame();
    return record;
  }, selector);
  return async () => {
    const { tops, missing } = await recorder.evaluate(async (record) => {
      await new Promise((done) => setTimeout(done, 500));
      record.stop();
      return { tops: record.tops, missing: record.missing };
    });
    if (missing > 0 && !mayBeMissing) {
      throw new Error(`"${selector}" was missing in ${missing} frames`);
    }
    return tops;
  };
}

/** The server log of a local run with no mail server, where the links are written. */
export const serverLog = process.env.E2E_SERVER_LOG?.trim() ?? "";

/** Never put the result in a test title or an assertion message: it logs a person in. */
export async function readLinkFor(email: string): Promise<string> {
  let link = "";
  await expect
    .poll(() => {
      const line = readFileSync(serverLog, "utf8")
        .split("\n")
        .filter((entry) => entry.includes(` for ${email}: `))
        .at(-1);
      link = line?.split(`${email}: `)[1]?.trim() ?? "";
      return link.length > 0;
    })
    .toBe(true);
  return link;
}

export async function confirmLink(page: Page, link: string): Promise<void> {
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Open this login link" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

type StoredDraft = Record<string, unknown>;

/**
 * The browser keeps a draft for each account: this is the one of the account
 * last logged in here, or a guest's while it has none.
 */
function draftInBrowser(page: Page, draft?: StoredDraft | null) {
  return page.evaluate((next): StoredDraft | null => {
    const plain = "create-flow-anonymous";
    const last = localStorage.getItem("create-flow-last-account");
    const own = last && `${plain}:${JSON.parse(last).id}`;
    const names = own ? [own, `${own}:next`, plain] : [plain];
    const name = names.find((key) => localStorage.getItem(key)) ?? names[0]!;
    if (next === null) localStorage.removeItem(name);
    else if (next) localStorage.setItem(name, JSON.stringify(next));
    return JSON.parse(localStorage.getItem(name) ?? "null");
  }, draft);
}

export const browserDraft = (page: Page) => draftInBrowser(page);

/** Null removes it. */
export const putDraft = (page: Page, draft: StoredDraft | null) =>
  draftInBrowser(page, draft);

export const testWithStoredFiles = test.extend({
  // A private WebKit window cannot keep a file in IndexedDB, and that is the
  // only kind the usual `context` opens.
  context: async ({ context, browserName, playwright }, provide, testInfo) => {
    if (browserName !== "webkit") return provide(context);
    const lasting = await playwright.webkit.launchPersistentContext(
      "",
      testInfo.project.use,
    );
    await provide(lasting);
    await lasting.close();
  },
});

const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** A picture waiting for its upload, picked for the draft now in this browser. */
export const stageLogo = (page: Page) =>
  page.evaluate(
    (base64) =>
      new Promise<void>((resolve, reject) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const file = new File([bytes], "mill.png", { type: "image/png" });
        const request = indexedDB.open("community-rule-pending-uploads", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("communityAvatar");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const write = db.transaction("communityAvatar", "readwrite");
          write.objectStore("communityAvatar").put(
            {
              file,
              draft: localStorage.getItem("create-flow-logo-draft") ?? "",
            },
            "pending",
          );
          write.onerror = () => reject(write.error);
          write.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
    ONE_PIXEL_PNG,
  );

/** Where the letters of an element's first line stand, from the top of the screen. */
export const baseline = (locator: Locator) =>
  locator.evaluate((el) => {
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0";
    const text = document
      .createTreeWalker(el, NodeFilter.SHOW_TEXT)
      .nextNode() as Text;
    // In a flex parent the mark alone would be placed as an item of its own.
    const line = document.createElement("span");
    text.replaceWith(line);
    line.append(mark, text);
    const { bottom } = mark.getBoundingClientRect();
    line.replaceWith(text);
    return bottom;
  });

/**
 * Where the parts at the top of a finished Rule stand, and the edge its room
 * starts at. Text is taken with its line height.
 */
export const ruleTop = (page: Page) =>
  page
    .locator(".title-column")
    .filter({ visible: true })
    .last()
    .evaluate((column) => {
      const box = (el: Element | null | undefined) => {
        if (!el) return null;
        const { x, y, width, height, bottom } = el.getBoundingClientRect();
        return { x, y, width, height, bottom };
      };
      const status = [...column.querySelectorAll("p")]
        .find((line) => /^(Not yet a|A)greed/.test(line.textContent ?? ""))
        ?.closest(".border");
      return {
        room: box(column.parentElement)!.y,
        logo: box(column.querySelector("svg, img"))!,
        name: box(column.querySelector("h1, h2"))!,
        description: box(column.querySelector(":is(h1, h2) + p")),
        status: box(status),
        section: box(
          column.nextElementSibling!.querySelector("[data-name=Section] h2"),
        )!,
        scrolls: column.scrollHeight > column.clientHeight + 1,
      };
    });

/**
 * Checks the distances every finished Rule shares at one window width.
 *
 * @param below From the end of the top to the Rule under it, below 1024.
 */
export async function expectRuleTop(
  page: Page,
  width: number,
  { above = 32, below = 40 }: { above?: number; below?: number } = {},
) {
  const { room, logo, name, description, status, section } =
    await ruleTop(page);
  const near = (found: number, wanted: number, what: string) =>
    expect.soft(found, `${what} at ${width}`).toBeCloseTo(wanted, 0);
  near(logo.width, 72, "width of the logo");
  near(logo.height, 72, "height of the logo");
  near(logo.y - room, above, "above the logo");
  near(name.y - logo.bottom, width < 1024 ? 16 : 24, "logo to name");
  let end = name.bottom;
  if (description) {
    near(description.y - end, 12, "name to description");
    end = description.bottom;
  }
  if (status) {
    near(status.y - end, 24, "words to status box");
    end = status.bottom;
  }
  if (width < 1024) near(section.y - end, below, "end of the top to the Rule");
  else near(section.y, logo.y, "top of the first section");
  for (const part of [name, description, status]) {
    if (part) near(part.x, logo.x, "left edge");
  }
}
