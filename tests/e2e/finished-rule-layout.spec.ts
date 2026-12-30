import { test, expect } from "@playwright/test";
import { stubDestructiveApis } from "./helpers";

const WIDTHS = [390, 768, 1024, 1280, 1440, 1920];
const EXAMPLES = [
  "food-not-bombs",
  "mutual-aid-colorado",
  "boulder-county-street-medics",
];
const LOGO_PATH = "/api/uploads/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const LOGO =
  '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="#c00"/></svg>';

const FINISHED_RULE = {
  id: "11111111-2222-4333-8444-555555555555",
  title: "Juniper Street Food Share",
  summary: "Neighbors on Juniper Street who cook and share food twice a week.",
  document: {
    communityAvatarUrl: LOGO_PATH,
    surfaceColor: "hsl(174, 97%, 89%)",
    sections: [
      {
        categoryName: "Values",
        entries: [
          { title: "Care", body: "We look after one another. ".repeat(20) },
        ],
      },
    ],
  },
};

test.describe("Finished Rule layout", () => {
  test.beforeEach(async ({ page }) => {
    await stubDestructiveApis(page);
    await page.route(`**${LOGO_PATH}`, (route) =>
      route.fulfill({ body: LOGO, contentType: "image/svg+xml" }),
    );
    await page.addInitScript((rule) => {
      sessionStorage.setItem("createFlow.lastPublished", JSON.stringify(rule));
    }, FINISHED_RULE);
  });

  for (const path of ["/create/completed", "/use-cases/food-not-bombs/rule"]) {
    test(`${path} starts its name and text on the site logo's left edge`, async ({
      page,
    }) => {
      await page.goto(path);
      const heading = page.locator("h1:visible").first();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const left = async (selector: string) =>
          (await page.locator(selector).first().boundingBox())?.x;
        const edge = await left("header a:visible");
        await expect
          .poll(async () => (await heading.boundingBox())?.x, {
            message: `name at ${width}`,
          })
          .toBeCloseTo(edge ?? -1, 0);
        expect(await left("h1:visible + p"), `text at ${width}`).toBeCloseTo(
          edge ?? -1,
          0,
        );
      }
    });
  }

  for (const width of [390, 768, 1280]) {
    test(`the text under the name is 16 on 24 at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        "/create/completed",
        "/use-cases/food-not-bombs/rule",
      ]) {
        await page.goto(path);
        const text = page.locator("h1:visible + p").first();
        await expect(text).toHaveCSS("font-size", "16px");
        await expect(text).toHaveCSS("line-height", "24px");
      }
    });
  }

  for (const slug of EXAMPLES) {
    test(`${slug}'s Rule does not jump as it loads`, async ({ page }) => {
      await page.addInitScript(() => {
        const seen = { heights: [] as number[], shift: 0 };
        Object.assign(window, { seen });
        const look = () => {
          const height = document
            .querySelector("header")
            ?.getBoundingClientRect().height;
          if (height && !seen.heights.includes(height)) {
            seen.heights.push(height);
          }
          requestAnimationFrame(look);
        };
        look();
        // Only Chromium reports layout shifts.
        if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
          return;
        }
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            seen.shift += (entry as unknown as { value: number }).value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/use-cases/${slug}/rule`);
        await page.waitForLoadState("networkidle");
        const { heights, shift } = await page.evaluate(
          () =>
            (
              window as unknown as {
                seen: { heights: number[]; shift: number };
              }
            ).seen,
        );
        expect(heights, `header heights at ${width}`).toHaveLength(1);
        expect(shift, `layout shift at ${width}`).toBe(0);
      }
    });
  }

  for (const path of ["/create/completed", "/use-cases/food-not-bombs/rule"]) {
    test(`${path} keeps the Rule clear of its name and text`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.locator("h1:visible").first().waitFor();
      for (const [width, smallest] of [
        [390, 24],
        [768, 32],
        [1024, 56],
        [1280, 56],
        [1440, 64],
        [1920, 64],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        const gap = () =>
          page.evaluate((sideBySide) => {
            const title = document.querySelector(".title-column")!;
            const text = document.createRange();
            text.selectNodeContents(title);
            const lines = Array.from(text.getClientRects());
            const column = title.nextElementSibling!;
            const rule = column.getBoundingClientRect();
            const section = column
              .querySelector("[data-name=Section]")!
              .getBoundingClientRect();
            const end = (edge: "right" | "bottom") =>
              Math.max(...lines.map((line) => line[edge]));
            return Math.round(
              sideBySide
                ? section.left - end("right")
                : rule.top - end("bottom"),
            );
          }, width >= 1024);
        await expect
          .poll(gap, { message: `gap at ${width}` })
          .toBeGreaterThanOrEqual(smallest);
      }
    });
  }

  for (const width of [640, 768]) {
    test(`a long Rule keeps its color down to its last line at ${width}`, async ({
      page,
    }) => {
      await page.addInitScript(
        (rule) =>
          sessionStorage.setItem(
            "createFlow.lastPublished",
            JSON.stringify(rule),
          ),
        {
          ...FINISHED_RULE,
          document: {
            ...FINISHED_RULE.document,
            sections: [
              {
                categoryName: "Values",
                entries: [
                  {
                    title: "Care",
                    body: "We look after one another. ".repeat(300),
                  },
                ],
              },
            ],
          },
        },
      );
      await page.setViewportSize({ width, height: 1024 });
      await page.goto("/create/completed");
      const lastLine = page.getByRole("link", {
        name: "Tell an organizer what changed.",
      });
      await lastLine.scrollIntoViewIfNeeded();
      await expect(lastLine).toBeInViewport();
      await expect(page.locator("h1:visible")).not.toBeInViewport();
      const [colorEnd, textEnd] = await lastLine.evaluate((line) =>
        [line.closest(".section-tint")!, line].map(
          (box) => box.getBoundingClientRect().bottom,
        ),
      );
      expect(colorEnd).toBeGreaterThanOrEqual(textEnd);
    });
  }

  test("long names in a value's added section stay beside the Rule's line", async ({
    page,
  }) => {
    const name = "Doors_and_keys_".repeat(5);
    const fileName = `${"everyone_eats_".repeat(6)}2026.pdf`;
    await page.addInitScript(
      ({ rule, block }) =>
        sessionStorage.setItem(
          "createFlow.lastPublished",
          JSON.stringify({
            ...rule,
            document: {
              coreValues: [{ chipId: "care", label: "Care", meaning: "" }],
              customMethodCardFieldBlocksById: { care: [block] },
            },
          }),
        ),
      {
        rule: FINISHED_RULE,
        block: {
          kind: "upload",
          id: "gate",
          blockTitle: name,
          fileName,
          assetUrl: "/api/uploads/bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
        },
      },
    );
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/create/completed");
      const card = page.getByRole("article").filter({ hasText: name });
      const { right } = await card.evaluate((node) =>
        node.getBoundingClientRect().toJSON(),
      );
      for (const words of [
        card.getByRole("heading", { name }),
        card.getByRole("link", { name: fileName }),
      ]) {
        const end = await words.evaluate((node) => {
          const text = document.createRange();
          text.selectNodeContents(node);
          return text.getBoundingClientRect().right;
        });
        expect(end, `right edge at ${width}`).toBeLessThanOrEqual(right);
      }
    }
  });

  test("the uploaded logo takes the Rule's color and text stops at 560", async ({
    page,
  }) => {
    await page.goto("/create/completed");
    const logo = page.locator(`img[src="${LOGO_PATH}"]`);
    await expect(logo).toBeVisible();

    // A parent with its own layer would leave the logo in its own red.
    const shot = await logo.screenshot();
    const [red, green, blue] = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return Array.from(
        context.getImageData(image.width / 2, image.height / 2, 1, 1).data,
      );
    }, shot.toString("base64"));
    expect(red).toBeLessThan(green);
    expect(red).toBeLessThan(blue);

    await page.setViewportSize({ width: 1920, height: 900 });
    const paragraph = page.getByText("We look after one another.").first();
    expect((await paragraph.boundingBox())?.width).toBeLessThanOrEqual(560);
  });
});
