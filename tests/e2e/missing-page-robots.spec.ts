import { expect, test, type Page } from "@playwright/test";
import metadata from "../../messages/en/metadata.json";
import notFoundPage from "../../messages/en/pages/notFoundPage.json";

const TITLE = metadata.titleTemplate.replace("%s", metadata.notFound.title);

const tagsIn = (page: Page) =>
  page.evaluate(() => ({
    title: document.title,
    robots: [...document.querySelectorAll('meta[name="robots"]')].map((tag) =>
      tag.getAttribute("content"),
    ),
    canonicals: document.querySelectorAll('link[rel="canonical"]').length,
  }));

/**
 * The tags once they have not changed for a while. Next can add its own after
 * the page is shown, which a check that stops at the first match never sees.
 */
async function settledTags(page: Page) {
  await page.waitForLoadState("networkidle");
  let last = await tagsIn(page);
  await expect(async () => {
    const before = last;
    await page.waitForTimeout(1500);
    last = await tagsIn(page);
    expect(last).toEqual(before);
  }).toPass();
  return last;
}

/** The same tags in the answer itself, before any script has run. */
async function answeredTags(page: Page, path: string) {
  const html = await (await page.request.get(path)).text();
  return page.evaluate((text) => {
    const answer = new DOMParser().parseFromString(text, "text/html");
    return {
      title: [...answer.querySelectorAll("title")]
        .filter((title) => !title.closest("svg"))
        .map((title) => title.textContent)
        .join(" | "),
      robots: [...answer.querySelectorAll('meta[name="robots"]')].map((tag) =>
        tag.getAttribute("content"),
      ),
      canonicals: answer.querySelectorAll('link[rel="canonical"]').length,
    };
  }, html);
}

async function expectMissing(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: notFoundPage.heading }),
  ).toBeVisible();
  expect(await settledTags(page)).toEqual({
    title: TITLE,
    robots: ["noindex"],
    canonicals: 0,
  });
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Customize" })).toHaveCount(0);
}

for (const path of ["/create/review-template/nope", "/nope"]) {
  test(`${path} says noindex once, and a real template opened from there is open to search`, async ({
    page,
  }) => {
    const isInCreateFlow = path.startsWith("/create");
    await page.goto(path);
    await expectMissing(page);
    expect(await answeredTags(page, path)).toEqual({
      title: TITLE,
      robots: ["noindex"],
      canonicals: 0,
    });

    await page
      .getByRole("main")
      .getByRole("link", { name: /consensus/i })
      .click();
    await expect(page).toHaveURL(/\/create\/review-template\/consensus$/);
    const heading = page.getByRole("heading", { level: 1, name: "Consensus" });
    await expect(heading).toBeVisible();
    if (isInCreateFlow) await expect(heading).toBeFocused();
    expect(await settledTags(page)).toEqual({
      title: metadata.titleTemplate.replace("%s", "Consensus template"),
      robots: ["index, follow"],
      canonicals: 1,
    });
    await expect(page.getByRole("button", { name: "Customize" })).toBeEnabled();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expectMissing(page);
    // Outside the create flow, Back leaves focus where the reader was.
    if (isInCreateFlow) {
      await expect(
        page.getByRole("heading", { level: 1, name: notFoundPage.heading }),
      ).toBeFocused();
    }
  });
}
