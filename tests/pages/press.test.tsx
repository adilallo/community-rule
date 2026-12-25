import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import PressPage, { generateMetadata } from "../../app/(marketing)/press/page";
import messages from "../../messages/en/index";

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

const EMAIL = "medlab@colorado.edu";
const MAILTO = `mailto:${EMAIL}`;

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
      "In this kit",
      "At a glance",
      "Three communities wrote theirs first",
      messages.pages.about.fourQuestions.heading,
      messages.pages.about.fourQuestions.wishHeading,
      "Who we are",
      "Images",
      "Questions from the press",
      "Writing about CommunityRule?",
    ]);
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

  test("the interview answer links to the press contact", async () => {
    await renderPressPage();
    const before = screen.getAllByRole("link", { name: EMAIL }).length;

    fireEvent.click(
      screen.getByRole("button", { name: "Who can we interview?" }),
    );

    const links = screen.getAllByRole("link", { name: EMAIL });
    expect(links).toHaveLength(before + 1);
    expect(links.at(-1)).toHaveAttribute("href", MAILTO);
  });

  test("each kit link lands on a section of the page", async () => {
    const { container } = await renderPressPage();
    const links = within(
      screen.getByRole("navigation", { name: "In this kit" }),
    ).getAllByRole("link");

    expect(links).toHaveLength(5);
    for (const link of links) {
      expect(
        container.querySelector(link.getAttribute("href") ?? ""),
      ).not.toBeNull();
    }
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
