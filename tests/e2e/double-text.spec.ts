import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/learn",
  "/how-it-works",
  "/workshops",
  "/about",
  "/press",
  "/kit",
  "/privacy",
  "/terms",
  "/cookies",
  "/site-map",
  "/use-cases/mutual-aid-colorado",
  "/use-cases/food-not-bombs",
  "/use-cases/boulder-county-street-medics",
];

test.describe("text at twice its size", () => {
  for (const width of [320, 390, 768, 1280]) {
    test(`no page scrolls sideways or cuts a word at ${width}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      for (const path of PAGES) {
        const response = await page.goto(path);
        // Press, Kit, Privacy and Terms can be switched off.
        if (response?.status() === 404) continue;
        await page.evaluate(() => {
          // The sizes are in px, so a larger root size alone changes nothing.
          const sizes = [
            ...document.querySelectorAll<HTMLElement>("main *, footer *"),
          ].map((element) => {
            const { fontSize, lineHeight } = getComputedStyle(element);
            return { element, fontSize, lineHeight };
          });
          for (const { element, fontSize, lineHeight } of sizes) {
            if (!(element instanceof HTMLElement)) continue;
            element.style.fontSize = `calc(${fontSize} * 2)`;
            if (lineHeight !== "normal")
              element.style.lineHeight = `calc(${lineHeight} * 2)`;
          }
        });
        const room = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect.soft(room, path).toBeLessThanOrEqual(0);
        // A page that clips what is too wide does not scroll.
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll("main :is(h1, h2, h3, p)")]
            .filter((text) => {
              const range = document.createRange();
              range.selectNodeContents(text);
              return (
                getComputedStyle(text).position !== "absolute" &&
                range.getBoundingClientRect().right > innerWidth
              );
            })
            .map((text) => text.textContent),
        );
        expect.soft(cut, path).toEqual([]);
      }
    });
  }
});
