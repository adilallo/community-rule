import { expect, test, type Locator, type Page } from "@playwright/test";
import featureGrid from "../../messages/en/components/featureGrid.json";
import footer from "../../messages/en/components/footer.json";
import about from "../../messages/en/pages/about.json";
import home from "../../messages/en/pages/home.json";
import howItWorks from "../../messages/en/pages/howItWorks.json";
import learn from "../../messages/en/pages/learn.json";
import press from "../../messages/en/pages/press.json";
import templates from "../../messages/en/pages/templates.json";
import workshops from "../../messages/en/pages/workshops.json";

const BODY = "16/24 400";
const SMALL = "14/20 400";
const NAME = "16/20 500";
const PART = "20/28 700";
const SMALL_NAME = "14/18 500";

const FREEMAN =
  "The rules of decision-making must be open and available to everyone, and this can happen only if they are formalized.";

/** Size, line height and weight of the text, per page. */
const pages = (width: number): Record<string, [string, string][]> => {
  const isPhone = width < 640;
  const isSmall = width < 1024;
  const title = isPhone ? "32/36 500" : "64/72 500";
  const section = isPhone ? "28/36 700" : "36/44 700";
  const quote = isPhone ? PART : isSmall ? "32/36 500" : "52/56 500";
  return {
    "/": [
      [home.heroBanner.description, BODY],
      [home.cardSteps.title, section],
      [home.cardSteps.subtitle, BODY],
      [home.featureGrid.title, section],
      [home.featureGrid.features.decisionMaking.title, PART],
      [home.featureGrid.features.decisionMaking.description, BODY],
      [home.ruleStack.title, section],
      [home.ruleStack.subtitle, BODY],
      [FREEMAN, quote],
    ],
    "/templates": [
      [templates.title, title],
      [templates.subtitle, BODY],
    ],
    "/learn": [
      [learn.pageHeader.title.join(" "), title],
      [learn.groups.title, section],
      [learn.groups.items[0]!.title, PART],
      [learn.groups.items[0]!.description, BODY],
      [learn.tripleStep.heading, section],
      [learn.tripleStep.steps[0]!.title, PART],
      [learn.tripleStep.steps[0]!.body, SMALL],
      [learn.contentLockup.title, section],
      [learn.contentLockup.subtitle, BODY],
      [learn.tripleTextBlock.title, section],
      [learn.tripleTextBlock.columns[0]!.title, PART],
      [learn.tripleTextBlock.columns[0]!.description, isSmall ? BODY : SMALL],
      [learn.faq.title, section],
      [learn.faq.items[0]!.title, isSmall ? SMALL_NAME : NAME],
      [learn.faq.items[0]!.answer, isSmall ? SMALL : BODY],
    ],
    "/how-it-works": [
      [howItWorks.hero.title, title],
      [howItWorks.hero.lead, BODY],
      [howItWorks.hero.note, BODY],
      [howItWorks.path[0]!.tiles[0]!.title, PART],
      [howItWorks.sketch.lead, BODY],
      [howItWorks.sixThings.title, section],
      [howItWorks.sixThings.lead, BODY],
      [howItWorks.sixThings.items[0]!.title, isPhone ? SMALL_NAME : NAME],
      [howItWorks.sixThings.items[0]!.answer, isPhone ? SMALL : BODY],
    ],
    "/workshops": [
      [workshops.hero.title, title],
      [workshops.hero.body, BODY],
      [workshops.hero.credit, SMALL],
      [workshops.overview.title, section],
      [workshops.overview.body, BODY],
      [workshops.overview.rooms[0]!.label, NAME],
      [workshops.circle.title, section],
      [workshops.circle.paragraphs[0]!, BODY],
      [workshops.whoRunsIt.title, section],
      [workshops.quote.text, quote],
      [workshops.signup.title, section],
      [workshops.signup.sections.takeOn, NAME],
      [workshops.signup.side.questions[0]!.q, NAME],
      [workshops.signup.side.questions[0]!.a, SMALL],
    ],
    "/about": [
      [about.history.heading, section],
      [about.history.items[0]!.date!, NAME],
      [about.participantSelection.heading, section],
      [about.participantSelection.body, BODY],
      [about.participantSelection.footnote, SMALL],
      [about.fourQuestions.heading, section],
      [about.fourQuestions.cards[0]!.question.join(" "), PART],
      [about.fourQuestions.cards[0]!.line, BODY],
      [about.fourQuestions.wishHeading, section],
      [about.fourQuestions.wishParagraphs[0]!, BODY],
      [about.fourQuestions.statsHeading, PART],
      [about.fourQuestions.stats[0]!.value, section],
      [about.rebuildProcess.heading, section],
      [about.rebuildProcess.body, BODY],
      [about.narrativeBlock.heading, section],
      [about.narrativeBlock.addHeading, PART],
      [about.narrativeBlock.addLine, SMALL],
      [about.yourTurn.heading, section],
      [about.credits.heading, section],
      [about.credits.rows[0]!.role, SMALL],
      [about.credits.rows[0]!.name, NAME],
    ],
    "/press": [
      [press.header.title, title],
      [press.release.title, section],
      [press.release.body, BODY],
      [press.glance.title, PART],
      [press.glance.facts[0]!.label, SMALL],
      [press.stories.title, section],
      [FREEMAN, quote],
      [press.stories.items[0]!.kind, SMALL],
      [press.stories.items[0]!.name, PART],
      [press.stories.items[0]!.body, BODY],
      [press.people.title, section],
      [press.images.title, section],
      [press.images.body, BODY],
      [press.images.shareImages.label, SMALL],
      [press.images.screenshots.label, SMALL],
      [press.zine.title, section],
      [press.zine.body, BODY],
      [press.questions.title, section],
      [press.questions.items[0]!.title, isSmall ? SMALL_NAME : NAME],
      [press.questions.items[0]!.answer, isSmall ? SMALL : BODY],
      [press.closing.title, section],
    ],
  };
};

const type = (locator: Locator) =>
  locator.evaluate((element) => {
    const { fontSize, lineHeight, fontWeight } = getComputedStyle(element);
    return `${parseFloat(fontSize)}/${parseFloat(lineHeight)} ${fontWeight}`;
  });

const shown = (page: Page, text: string) =>
  page
    .getByRole("main")
    .getByText(text, { exact: true })
    .filter({ visible: true })
    .first();

/** Where the first line of the text stands. */
const baseline = (locator: Locator) =>
  locator.evaluate((element) => {
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0";
    element.prepend(mark);
    const { bottom } = mark.getBoundingClientRect();
    mark.remove();
    return bottom;
  });

for (const width of [390, 640, 768, 1024, 1280, 1440]) {
  test(`the public pages share one set of text sizes at ${width}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    for (const [path, texts] of Object.entries(pages(width))) {
      const response = await page.goto(path);
      // Press can be switched off.
      if (response?.status() === 404) continue;
      for (const [text, size] of texts) {
        expect
          .soft(await type(shown(page, text)), `${path} ${text.slice(0, 40)}`)
          .toBe(size);
      }
      // Longer lines are hard to follow. The top of About is drawn wider.
      const wide = await page
        .getByRole("main")
        .evaluate((main) =>
          [...main.querySelectorAll<HTMLElement>(".body-text, .small-text")]
            .filter((element) => element.offsetWidth > 560)
            .map((element) => element.textContent?.slice(0, 40)),
        );
      expect.soft(wide, path).toEqual([]);
    }
  });

  test(`centered text stays under the middle of its heading at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of Object.keys(pages(width))) {
      const response = await page.goto(path);
      if (response?.status() === 404) continue;
      const off = await page.getByRole("main").evaluate((main) =>
        [...main.querySelectorAll<HTMLElement>("p.body-text, p.small-text")]
          .filter(
            (element) =>
              element.offsetWidth > 0 &&
              getComputedStyle(element).textAlign === "center",
          )
          .filter((element) => {
            const own = element.getBoundingClientRect();
            const parent = element.parentElement!.getBoundingClientRect();
            return (
              Math.abs(
                own.left + own.width / 2 - parent.left - parent.width / 2,
              ) > 1
            );
          })
          .map((element) => element.textContent?.slice(0, 40)),
      );
      expect.soft(off, path).toEqual([]);
    }
  });
}

for (const width of [390, 768, 1024, 1280]) {
  test(`the footer has its sizes and spaces at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/templates");
    const foot = page.getByRole("contentinfo");
    const line = foot.locator("p").filter({ hasText: footer.changed.question });
    expect(await type(line)).toBe(width < 640 ? SMALL : BODY);
    const { bluesky, gitea, mastodon } = footer.social;
    const [first, second, third] = await Promise.all(
      [bluesky, gitea, mastodon].map(({ label }) =>
        baseline(foot.getByText(label, { exact: true })),
      ),
    );
    const apart = width < 1024 ? 40 : 52;
    // The three icons differ in height by a pixel.
    expect(Math.abs(second! - first! - apart)).toBeLessThanOrEqual(1);
    expect(Math.abs(third! - second! - apart)).toBeLessThanOrEqual(1);

    const links = foot
      .getByRole("link", { name: footer.legal.siteMap, exact: true })
      .locator("xpath=..");
    const { rows, between } = await links.evaluate((row) => {
      const boxes = [...row.children].map((link) =>
        link.getBoundingClientRect(),
      );
      return {
        rows: new Set(boxes.map(({ top }) => Math.round(top))).size,
        between: boxes[1]!.left - boxes[0]!.right,
      };
    });
    const row = 24 * (2 * rows - 1);
    const licenseAbove = width < 640 ? 20 + 32 : width < 1024 ? 20 + 12 : 0;
    const legal = await links.locator("xpath=..").boundingBox();
    expect(legal!.height).toBeCloseTo(licenseAbove + row, 0);
    if (width >= 640) {
      expect(rows).toBe(1);
      expect(between).toBeCloseTo(width < 1024 ? 24 : 32, 0);
    }
  });

  test(`the link on Home stands 16 under its paragraph at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const text = await shown(page, home.featureGrid.subtitle).boundingBox();
    const link = await shown(page, featureGrid.linkText).boundingBox();
    expect(link!.y - text!.y - text!.height).toBeCloseTo(16, 0);
  });

  test(`the title of Templates starts below the header at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/templates");
    const header = (await page.getByRole("banner").boundingBox())!;
    const title = (await page
      .getByRole("heading", { level: 1 })
      .boundingBox())!;
    expect(title.y - header.y - header.height).toBeCloseTo(
      width < 1024 ? 20 : 12,
      0,
    );
  });
}

for (const width of [1024, 1280]) {
  test(`a heading and the text beside it stand on one line at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const pairs: [string, string, string][] = [
      ["/", home.cardSteps.title, home.cardSteps.subtitle],
      ["/", home.ruleStack.title, home.ruleStack.subtitle],
      ["/about", about.rebuildProcess.heading, about.rebuildProcess.body],
      [
        "/about",
        about.fourQuestions.wishHeading,
        about.fourQuestions.wishParagraphs[0]!,
      ],
      [
        "/how-it-works",
        howItWorks.sixThings.title,
        howItWorks.sixThings.items[0]!.title,
      ],
      [
        "/how-it-works",
        howItWorks.stuck.title,
        howItWorks.stuck.items[0]!.title,
      ],
    ];
    for (const [path, heading, text] of pairs) {
      await page.goto(path);
      const [left, right] = await Promise.all(
        [heading, text].map((words) => baseline(shown(page, words))),
      );
      expect.soft(left, heading).toBeCloseTo(right!, 0);
    }
  });
}

const learnTitle: Record<number, string[]> = {
  // As drawn.
  640: ["See how", "communities use", "CommunityRule"],
  768: ["See how communities", "use CommunityRule"],
  900: ["See how communities", "use CommunityRule"],
  1023: ["See how communities", "use CommunityRule"],
};
for (const [width, lines] of Object.entries(learnTitle)) {
  test(`the title of Learn breaks into even lines at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: Number(width), height: 900 });
    await page.goto("/learn");
    await page.evaluate(() => document.fonts.ready);
    const heading = page.getByRole("heading", { level: 1 });
    const found = await heading.evaluate((element) => {
      const words = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const rows = new Map<number, string>();
      while (words.nextNode()) {
        const node = words.currentNode;
        for (const { 0: word, index } of node.textContent!.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          const top = Math.round(range.getBoundingClientRect().top);
          rows.set(top, `${rows.get(top) ?? ""} ${word}`.trim());
        }
      }
      return [...rows.values()];
    });
    expect(found).toEqual(lines);
  });
}
