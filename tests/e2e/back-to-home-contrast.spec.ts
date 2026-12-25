import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import invite from "../../messages/en/pages/invite.json";

/** The login pages put an arrow before the same words. */
const LINK_NAME = invite.backToHome;
/** Below 640 the link sits inside the dark card, above it on the page's own color. */
const WIDTHS = [320, 390, 639, 640, 1280];
const TOKEN = "a".repeat(64);
const PAGES = [
  "/login",
  `/login/confirm?token=${TOKEN}`,
  `/invite/confirm?token=${TOKEN}`,
  `/email-change/confirm?token=${TOKEN}`,
];

for (const path of PAGES) {
  test(`the link back is readable on ${path.split("?")[0]}`, async ({
    page,
  }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      const link = page
        .getByRole("link", { name: LINK_NAME })
        .filter({ visible: true });
      await expect(link).toHaveCount(1);
      await link.evaluate((el) => el.setAttribute("data-link-back", ""));
      const { passes, violations } = await new AxeBuilder({ page })
        .include("[data-link-back]")
        .withRules(["color-contrast"])
        .analyze();
      expect(violations, `at ${width}`).toEqual([]);
      expect(passes, `at ${width}`).toHaveLength(1);
    }
  });
}
