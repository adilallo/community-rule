import { describe, test, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render } from "../utils/test-utils";
import HowItWorksPage from "../../app/(marketing)/how-it-works/page";
import messages from "../../messages/en/index";
import {
  formatHowItWorksByline,
  howItWorksReadMinutes,
} from "../../lib/howItWorksGuide";

vi.mock("next/dynamic", () => ({
  default: (importFn) => {
    const Component = vi.fn(({ relatedPosts }) => (
      <section data-testid="related-articles">
        Related articles
        {relatedPosts.map(({ slug, frontmatter }) => (
          <p key={slug}>{`${frontmatter.title}: ${frontmatter.description}`}</p>
        ))}
      </section>
    ));
    return Component;
  },
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchListedPublishedRules: vi.fn(async () => null),
    fetchPublishedRuleDetail: vi.fn(async () => null),
  };
});

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

vi.mock("../../app/components/sections/ContentBanner", () => ({
  default: ({ post, variant }) => (
    <section data-testid="content-banner" data-variant={variant}>
      <h1>{post.frontmatter.title}</h1>
      <p>{post.frontmatter.description}</p>
    </section>
  ),
}));

vi.mock("../../app/components/sections/AskOrganizer", () => ({
  default: ({ title, subtitle, buttonText }) => (
    <section data-testid="ask-organizer">
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <button type="button">{buttonText}</button>
    </section>
  ),
}));

async function renderPage() {
  const ui = await HowItWorksPage();
  return render(ui);
}

describe("HowItWorksPage", () => {
  const page = messages.pages.howItWorks;

  test("names and describes related articles the way Learn does", async () => {
    await renderPage();

    const { articleTitles, articleSummaries } = messages.pages.learn;
    for (const slug of page.relatedSlugs) {
      expect(
        screen.getByText(`${articleTitles[slug]}: ${articleSummaries[slug]}`),
      ).toBeInTheDocument();
    }
  });

  test("renders banner, guide sections, related articles, and ask organizer", async () => {
    await renderPage();

    expect(screen.getByTestId("content-banner")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: page.banner.title }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("content-banner")).toHaveAttribute(
      "data-variant",
      "guide",
    );
    expect(screen.getByText(page.banner.description)).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "What you will have by the end" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sketch it in CommunityRule" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(page.teamRule.caption),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: page.closing.createRule }),
    ).toHaveAttribute("href", page.closing.createRuleHref);
    expect(
      screen.getByRole("link", { name: page.closing.downloadKit }),
    ).toHaveAttribute("href", page.closing.downloadKitHref);
    expect(
      screen.getByRole("link", { name: page.byline.beforeYouStart }),
    ).toHaveAttribute("href", "#before-you-start");
    expect(
      screen.getByText(
        formatHowItWorksByline(page, howItWorksReadMinutes(page)).trim(),
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "The Smallest Room" }),
    ).toHaveAttribute("href", "/blog/resolving-active-conflicts");
    expect(screen.queryByText(/\[Confirm how long/)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Dated entries from groups/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Updates from groups" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No community has sent an update yet. Yours can be the first.",
      ),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("related-articles")).toBeInTheDocument();
    });

    expect(screen.getByTestId("ask-organizer")).toBeInTheDocument();
    expect(
      screen.getByText(messages.pages.home.askOrganizer.title),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/How the Platform Works: From Chaos to Clarity/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/The Four Pillars of Governance/),
    ).not.toBeInTheDocument();
  });

  test("team Rule chips open a part instead of being named Select Transparency", async () => {
    const user = userEvent.setup();
    await renderPage();
    expect(
      screen.queryByRole("button", { name: "Select Transparency" }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Open Transparency" }),
    );
    expect(
      screen.getByRole("heading", { name: "Transparency" }),
    ).toBeInTheDocument();
  });

  test("gives each flow screen a one-sentence caption", async () => {
    await renderPage();

    expect(
      screen.getByText(
        "A value in CommunityRule with one row for what it means and one for the signs it is slipping.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "A screen of cards for how you decide with the suggested cards tagged Recommended.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Final review in CommunityRule with the Rule as one card and a chip for each part.",
      ),
    ).toBeInTheDocument();
  });

  test("clips body ornaments at the page frame and keeps them behind copy", async () => {
    const { container } = await renderPage();

    const page = container.querySelector("div.min-h-screen");
    expect(page).toHaveClass("overflow-x-clip");

    const right = container.querySelector('[data-node-id="19003:23575"]');
    const left = container.querySelector('[data-node-id="19003:23576"]');
    expect(right).toHaveClass(
      "z-0",
      "left-[87.19%]",
      "right-0",
      "top-[266px]",
      "lg:left-[84.86%]",
      "lg:top-[255px]",
    );
    expect(left).toHaveClass("z-0", "left-0", "right-[88.38%]", "top-[811px]");

    const rightImg = right?.querySelector("img");
    const leftImg = left?.querySelector("img");
    expect(rightImg).toHaveAttribute(
      "src",
      "/assets/shapes/how-shape-2.svg",
    );
    expect(leftImg).toHaveAttribute("src", "/assets/shapes/how-shape-1.svg");
    expect(rightImg).toHaveClass("object-contain");
    expect(leftImg).toHaveClass("object-contain");
  });
});
