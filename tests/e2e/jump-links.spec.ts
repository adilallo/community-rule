import { test, expect } from "@playwright/test";

const JUMPS = [
  {
    path: "/workshops",
    link: "Talk to a facilitator",
    heading: "Tell us about your organization",
  },
  {
    path: "/how-it-works",
    link: "Six things to settle first",
    heading: "Settle six things before you start",
  },
];

for (const width of [390, 1280]) {
  for (const { path, link, heading } of JUMPS) {
    test(`"${link}" on ${path} stops 24 above its heading at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await page
        .getByRole("main")
        .getByRole("link", { name: link, exact: true })
        .first()
        .click();
      const target = page.getByRole("heading", { name: heading, exact: true });
      await expect(target).toBeFocused();
      await expect
        .poll(async () => Math.round((await target.boundingBox())!.y))
        .toBe(24);
    });
  }
}
