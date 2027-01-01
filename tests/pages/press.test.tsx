import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import PressPage, { generateMetadata } from "../../app/(marketing)/press/page";
import messages from "../../messages/en/index";

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

const EMAIL = "hello@communityrule.info";
const MAILTO = `mailto:${EMAIL}`;
const FILES = "/assets/marketing/press";

async function renderPressPage() {
  return render(await PressPage());
}

describe("press page", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("shows its sections in the drawn order", async () => {
    await renderPressPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Press" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "The release",
      "At a glance",
      "Three communities wrote theirs first",
      messages.pages.about.fourQuestions.heading,
      messages.pages.about.fourQuestions.wishHeading,
      "Who we are",
      "Images",
      "Structure Before Crisis",
      "Questions from the press",
      "Writing about CommunityRule?",
    ]);
  });

  test("keeps space beside the Mutual Aid Colorado mark", async () => {
    const { container } = await renderPressPage();
    const logo = container.querySelector(
      'img[src$="case-study-mutual-aid.svg"]',
    );
    expect(logo).toHaveClass("object-contain", "px-[13.1%]");
    expect(
      logo?.closest(
        '[class*="bg-[var(--color-surface-default-brand-mutual-aid)]"]',
      ),
    ).toBeInTheDocument();
  });

  test("every way to write reaches the one press contact", async () => {
    await renderPressPage();

    for (const name of [
      EMAIL,
      "Ask for the embargoed release",
      "Email the press contact",
      "Ask to interview them, Mutual Aid Colorado",
      "Ask to interview them, Boulder Food Not Bombs",
    ]) {
      for (const link of screen.getAllByRole("link", { name })) {
        expect(link).toHaveAttribute("href", MAILTO);
      }
    }
  });

  test("the contact is an address, with nobody's name beside it", async () => {
    const { container } = await renderPressPage();

    expect(container).toHaveTextContent(`One contact for press is ${EMAIL}.`);
    expect(container).toHaveTextContent(`Write to ${EMAIL}. We can`);
    expect(container).not.toHaveTextContent("medlab@colorado.edu");
  });

  test("the interview answer names who to ask and links to the press contact", async () => {
    const { container } = await renderPressPage();
    const before = screen.getAllByRole("link", { name: EMAIL }).length;

    fireEvent.click(
      screen.getByRole("button", { name: "Who can we interview?" }),
    );

    const links = screen.getAllByRole("link", { name: EMAIL });
    expect(links).toHaveLength(before + 1);
    expect(links.at(-1)).toHaveAttribute("href", MAILTO);
    expect(container).toHaveTextContent(
      `Nathan Schneider and Dani Shipley. We can also ask Boulder Food Not Bombs and Mutual Aid Colorado. Write to ${EMAIL} and we will set it up.`,
    );
  });

  test("lists no section links in the page itself", async () => {
    const { container } = await renderPressPage();

    expect(container.querySelectorAll('a[href^="#"]')).toHaveLength(0);
    expect(screen.queryByText("In this kit")).not.toBeInTheDocument();
  });

  test("each story opens that community's page", async () => {
    await renderPressPage();

    for (const [name, slug] of [
      ["Mutual Aid Colorado", "mutual-aid-colorado"],
      ["Boulder Food Not Bombs", "food-not-bombs"],
      ["Boulder County Street Medics", "boulder-county-street-medics"],
    ]) {
      expect(
        screen.getByRole("link", { name: `Read their story, ${name}` }),
      ).toHaveAttribute("href", `/use-cases/${slug}`);
    }
  });

  test("only the medics' card offers no interview", async () => {
    await renderPressPage();

    expect(
      screen
        .getAllByRole("link", { name: /^Ask to interview them/ })
        .map((link) => link.getAttribute("aria-label")),
    ).toEqual([
      "Ask to interview them, Mutual Aid Colorado",
      "Ask to interview them, Boulder Food Not Bombs",
    ]);
  });

  test("says what the medics do and not where", async () => {
    await renderPressPage();

    expect(
      screen.getByText("Teaches first aid free to anyone."),
    ).toBeInTheDocument();
  });

  test("names the three people in order, each with a photo", async () => {
    const { container } = await renderPressPage();

    const people = [...container.querySelectorAll("#press-people li")];
    expect(
      people.map((person) => person.querySelector("p")?.textContent),
    ).toEqual(["Nathan Schneider", "Andy DiLallo", "Dani Shipley"]);
    for (const person of people) {
      expect(person.querySelector("img")).not.toBeNull();
    }
    expect(people[1]?.querySelector("img")).toHaveAttribute(
      "src",
      `${FILES}/andy-dilallo.webp`,
    );
  });

  test("shows small copies of the pictures and links to the full size", async () => {
    await renderPressPage();

    const { download, screenshots, shareImages } = messages.pages.press.images;
    expect(shareImages.items).toHaveLength(3);
    expect(screenshots.items).toHaveLength(6);
    for (const { slug, alt, caption } of [
      ...shareImages.items,
      ...screenshots.items,
    ]) {
      const picture = screen.getByRole("img", { name: alt });
      expect(picture.closest("figure")).toHaveTextContent(caption);
      expect(picture).toHaveAttribute("src", `${FILES}/${slug}.webp`);
      expect(picture).toHaveAttribute(
        "srcset",
        `${FILES}/${slug}.webp 480w, ${FILES}/${slug}-2x.webp 1120w`,
      );
    }

    expect(screen.getByRole("link", { name: download })).toHaveAttribute(
      "href",
      `${FILES}/communityrule-images.zip`,
    );
  });

  // The pictures and the ZIP are added when the page goes live.
  test.skipIf(!existsSync(join("public", FILES)))(
    "has every picture and the ZIP it points to",
    async () => {
      const { container } = await renderPressPage();

      const files = new Set(
        container.innerHTML.match(new RegExp(`${FILES}/[\\w-]+\\.\\w+`, "g")),
      );
      expect(files.size).toBe(20);
      for (const file of files) {
        expect(existsSync(join("public", file)), file).toBe(true);
      }
    },
  );

  test("shows the zine's card as Learn has it, under a heading of its own", async () => {
    await renderPressPage();

    const slug = "structure-before-crisis";
    const { articleTitles, articleSummaries } = messages.pages.learn;
    const section = screen.getByRole("region", {
      name: "Structure Before Crisis",
    });
    expect(
      within(section).getByText(/^Mutual Aid Colorado and Dani Shipley wrote/),
    ).toBeInTheDocument();
    const card = within(section).getByRole("link");
    expect(card).toHaveAttribute("href", `/blog/${slug}`);
    expect(
      within(card).getByRole("heading", {
        level: 3,
        name: articleTitles[slug],
      }),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent(articleSummaries[slug]);
  });

  test("lists the seven facts and leaves out figures nobody has settled", async () => {
    await renderPressPage();

    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(
      [
        "Launch",
        "Boulder launch party",
        "Metagov",
        "Made by",
        "Cost",
        "License",
        "Privacy",
      ],
    );
    expect(
      screen.getByText(
        "A live talk with one or two beta communities on 17 February 2027. The talk is under the same embargo.",
      ),
    ).toBeInTheDocument();
    for (const stat of messages.pages.about.fourQuestions.stats) {
      expect(screen.queryByText(stat.line)).not.toBeInTheDocument();
    }
    // The frames mark every unsettled figure and name with square brackets.
    expect(screen.queryByText(/\[/, { ignore: "script" })).toBeNull();
  });

  test("stays out of search until its words are approved", () => {
    expect(generateMetadata().robots).toEqual({ index: false, follow: false });
  });

  test("prints no embargo date anywhere, in the page or its description", () => {
    const words = JSON.stringify([
      messages.pages.press,
      messages.metadata.press,
    ]);

    expect(words).not.toMatch(/embargoed until/i);
    expect(words).not.toMatch(/6am/i);
    expect(words).not.toMatch(/16 February/);
    expect(words).not.toMatch(/embargo dates/i);
  });

  // 6am Mountain time on 18 February 2027 is 13:00 UTC.
  test.each(["2027-02-18T12:59:59Z", "2027-02-18T13:00:01Z"])(
    "a clock at %s does not lift the embargo",
    async (now) => {
      vi.useFakeTimers({ now: new Date(now), toFake: ["Date"] });
      await renderPressPage();

      expect(screen.getByText(/when the embargo lifts/)).toBeInTheDocument();
      expect(generateMetadata().robots).toEqual({
        index: false,
        follow: false,
      });
    },
  );
});
