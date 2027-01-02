import { test, expect, type Page, type Response } from "@playwright/test";
import { getBlogPostBySlug, getBlogPostFiles } from "../../lib/content";
import { getGovernanceTemplatesForHome } from "../../lib/templates/governanceTemplateCatalog";
import home from "../../messages/en/pages/home.json";
import learn from "../../messages/en/pages/learn.json";
import notFound from "../../messages/en/pages/notFoundPage.json";
import { stubDestructiveApis } from "./helpers";

const STEADY_STYLES = `
  /* stop caret and selection flicker */
  * { caret-color: transparent !important; }
  ::selection { background: transparent !important; }
  /* hide scrollbars */
  ::-webkit-scrollbar { display: none !important; }
  html { scrollbar-width: none !important; }
  /* stabilize font rasterization */
  * {
    text-rendering: geometricPrecision !important;
    -webkit-font-smoothing: antialiased !important;
    -moz-osx-font-smoothing: grayscale !important;
  }
`;

// The seed script picks a picture to replace by these test titles.
test.describe("Visual Regression Tests", () => {
  let refusedFiles: string[];

  test.beforeEach(async ({ page }) => {
    refusedFiles = [];
    // Some components put something else in the place of a broken image, and
    // a CSS background is no image in the page. Both show here only. Not
    // every browser marks a missing font as failed, so fonts count here too.
    page.on("response", (response) => {
      if (
        ["image", "font"].includes(response.request().resourceType()) &&
        response.status() >= 400
      ) {
        refusedFiles.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await stubDestructiveApis(page);
  });

  function expectPage(page: Page, response: Response | null, path: string) {
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(path);
  }

  /** The addresses of the images on the page that cannot be painted. */
  function brokenImages(page: Page) {
    return page.evaluate(async () => {
      // Of a cover drawn for two widths, one is always hidden and never loads.
      const shown = [...document.images].filter(
        (image) => image.getClientRects().length > 0,
      );
      const broken = await Promise.all(
        shown.map(async (image) => {
          const painted =
            image.complete &&
            image.naturalWidth > 0 &&
            (await image.decode().then(
              () => true,
              () => false,
            ));
          return painted ? [] : [image.currentSrc || image.src];
        }),
      );
      return broken.flat();
    });
  }

  async function settle(page: Page) {
    await page.waitForLoadState("networkidle");
    // A navigation drops added styles, so they come after it.
    await page.addStyleTag({ content: STEADY_STYLES });

    // Images further down load only once they are scrolled to.
    await page.evaluate(async () => {
      for (const image of [...document.images]) {
        image.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
      }
    });
    await expect
      .poll(() => brokenImages(page), { message: "images that do not show" })
      .toEqual([]);

    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      // A "… Fallback" face only names a font of the system, which may lack it.
      return [...document.fonts]
        .filter(({ family }) => !/ Fallback"?$/.test(family))
        .map(({ family, status }) => ({ family, status }));
    });
    expect(fonts.filter(({ status }) => status === "error")).toEqual([]);
    expect(
      fonts.filter(({ status }) => status === "loaded").length,
    ).toBeGreaterThan(0);
    expect(refusedFiles, "images and fonts the server refused").toEqual([]);

    await page.evaluate(() =>
      window.scrollTo({ left: 0, top: 0, behavior: "instant" }),
    );
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  }

  async function openHome(page: Page) {
    expectPage(page, await page.goto("/"), "/");
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toContainText(home.heroBanner.title);
    await expect(title).toContainText(home.heroBanner.subtitle);

    const templates = getGovernanceTemplatesForHome();
    await expect(
      page.locator('a[href^="/create/review-template/"]'),
    ).toHaveCount(templates.length);
    for (const template of templates) {
      await expect(
        page
          .locator(`a[href="/create/review-template/${template.slug}"]`)
          .getByRole("heading", { name: template.title, exact: true }),
      ).toBeVisible();
    }
    await settle(page);
  }

  test("homepage full page screenshot", async ({ page }) => {
    await openHome(page);
    await expect(page).toHaveScreenshot("homepage-full.png", {
      fullPage: true,
    });
  });

  test("homepage viewport screenshot", async ({ page }) => {
    await openHome(page);
    await expect(page).toHaveScreenshot("homepage-viewport.png");
  });

  test("blog listing page", async ({ page }) => {
    // The articles are listed on Learn, and /blog sends people there.
    expectPage(page, await page.goto("/blog"), "/learn");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: learn.pageHeader.title.join(" "),
        exact: true,
      }),
    ).toBeVisible();

    const articles = getBlogPostFiles().map(
      (file) => `/blog/${file.replace(/\.mdx?$/, "")}`,
    );
    expect(articles.length).toBeGreaterThan(0);
    const cards = await page
      .getByTestId("learn-article-grid")
      .locator('a[href^="/blog/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(cards.sort()).toEqual(articles.sort());

    await settle(page);
    await expect(page).toHaveScreenshot("blog-listing.png", {
      fullPage: true,
    });
  });

  test("blog post page", async ({ page }) => {
    const slug = "resolving-active-conflicts";
    const { title, description } = getBlogPostBySlug(slug)!.frontmatter;
    expectPage(page, await page.goto(`/blog/${slug}`), `/blog/${slug}`);
    const article = page.getByRole("main").getByRole("article").first();
    await expect(
      article.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    await expect(article).toContainText(description, { useInnerText: true });

    await settle(page);
    // Macs draw and measure text slightly differently. Down this long page that
    // adds up to more than the limit, so only this page has a picture for each.
    const picture =
      process.platform === "darwin" ? "blog-post-mac.png" : "blog-post.png";
    await expect(page).toHaveScreenshot(picture, { fullPage: true });
  });

  test("404 error page", async ({ page }) => {
    const path = "/non-existent-page";
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(path);
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", {
        level: 1,
        name: notFound.heading,
        exact: true,
      }),
    ).toBeVisible();
    for (const [name, href] of [
      [notFound.goHomeCta, "/"],
      [notFound.browseTemplatesCta, "/templates"],
    ]) {
      const way = main.getByRole("link", { name, exact: true });
      await expect(way).toBeVisible();
      await expect(way).toHaveAttribute("href", href);
    }

    await settle(page);
    await expect(page).toHaveScreenshot("404-error.png");
  });
});
