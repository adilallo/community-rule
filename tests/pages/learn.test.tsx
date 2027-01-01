import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import LearnPage from "../../app/(marketing)/learn/page";

vi.mock("../../lib/content", () => ({
  getAllBlogPosts: vi.fn(),
}));

vi.mock("../../app/components/sections/AskOrganizer", () => ({
  default: ({
    title,
    subtitle,
    buttonText,
  }: {
    title: string;
    subtitle: string;
    buttonText: string;
  }) => (
    <div data-testid="ask-organizer">
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <button type="button">{buttonText}</button>
    </div>
  ),
}));

const mockPosts = [
  {
    slug: "resolving-active-conflicts",
    frontmatter: {
      title: "Resolving Active Conflicts",
      description: "Practical steps for resolving conflicts",
      author: "CommunityRule",
      date: "2025-04-15",
      thumbnail: {
        vertical: "resolving-active-conflicts-vertical.svg",
        horizontal: "resolving-active-conflicts-horizontal.svg",
      },
    },
    content: "",
    htmlContent: "",
    filePath: "resolving-active-conflicts.md",
    lastModified: new Date(),
  },
  {
    slug: "operational-security-mutual-aid",
    frontmatter: {
      title: "Operational Security for Mutual Aid",
      description: "Tactics to protect members",
      author: "CommunityRule",
      date: "2025-04-10",
      thumbnail: {
        vertical: "operational-security-mutual-aid-vertical.svg",
        horizontal: "operational-security-mutual-aid-horizontal.svg",
      },
    },
    content: "",
    htmlContent: "",
    filePath: "operational-security-mutual-aid.md",
    lastModified: new Date(),
  },
];

describe("LearnPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { getAllBlogPosts } = await import("../../lib/content");
    vi.mocked(getAllBlogPosts).mockReturnValue(mockPosts);
  });

  it("offers the guide and an organizer in the phone header", async () => {
    render(<LearnPage />);

    const header = screen
      .getByRole("heading", { level: 1 })
      .closest("section")!;
    const guide = within(header).getByRole("link", { name: "Read the guide" });
    expect(guide).toHaveAttribute("href", "/how-it-works");
    expect(guide.parentElement).toHaveClass("md:hidden");

    fireEvent.click(
      within(header).getByRole("button", { name: "Ask an organizer" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Ask an organizer" }),
    ).toBeInTheDocument();
  });

  it("renders the learn sections, with the guide first and the FAQ open", () => {
    render(<LearnPage />);

    expect(
      screen.getByRole("heading", { name: /See how communities use/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "View Boulder County Street Medics use case",
      }),
    ).toHaveAttribute("href", "/use-cases/boulder-county-street-medics");
    expect(
      screen.getByRole("heading", { name: "Who is this for?" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Organizing is hard")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Find answers to your questions and read how other communities/,
      ),
    ).toBeInTheDocument();
    const guideLinks = screen.getAllByRole("link", { name: "Read the guide" });
    expect(guideLinks.length).toBeGreaterThan(0);
    for (const link of guideLinks) {
      expect(link).toHaveAttribute("href", "/how-it-works");
    }
    expect(
      screen.getByRole("heading", {
        name: "A horizontal group still has a structure",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Decide how you decide in the open"),
    ).toBeInTheDocument();

    const faq = screen.getByRole("region", {
      name: "Get answers to your questions",
    });
    expect(within(faq).getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "faq",
    );
    expect(
      within(faq).getByRole("button", {
        name: "Do we have to start from a blank page?",
      }),
    ).toHaveAttribute("aria-expanded", "true");

    expect(screen.getByTestId("ask-organizer")).toBeInTheDocument();
    expect(screen.getByText("Still have questions?")).toBeInTheDocument();
  });

  it("gives the guide its poster and date, and no card an author or a chip", () => {
    render(<LearnPage />);

    const cards = within(screen.getByTestId("learn-article-grid"));
    const [guide, ...articles] = cards.getAllByRole("link");
    expect(cards.queryByText("Start here")).not.toBeInTheDocument();
    expect(
      cards.queryByText("CommunityRule Creative Team"),
    ).not.toBeInTheDocument();
    expect(
      within(guide).getByRole("img", {
        name: "How your community writes its Rule",
      }),
    ).toHaveAttribute("src", "/content/blog/guide-card-poster.webp");
    expect(guide.style.getPropertyValue("--zine-card")).toBe("#D1BDF3");
    expect(within(guide).getByText("18 February 2027")).toBeInTheDocument();
    for (const article of articles) {
      expect(
        within(article).queryByText("18 February 2027"),
      ).not.toBeInTheDocument();
      expect(within(article).queryByRole("img")).not.toBeInTheDocument();
    }
  });

  it("renders the guide and one card per post, without a duplicate grid", () => {
    render(<LearnPage />);

    const grid = screen.getByTestId("learn-article-grid");
    expect(grid).toHaveClass("md:justify-center", "md:flex-wrap");
    expect(grid).toHaveClass("lg:[&>*]:w-[calc((100%-2*var(--space-600))/3)]");
    expect(grid).toHaveClass("xl:[&>*]:w-[calc((100%-3*var(--space-600))/4)]");

    const links = within(grid).getAllByRole("link");
    expect(links).toHaveLength(mockPosts.length + 1);

    expect(links[0]).toHaveAttribute("href", "/how-it-works");
    expect(links[1]).toHaveAttribute(
      "href",
      "/blog/operational-security-mutual-aid",
    );
    expect(links[2]).toHaveAttribute(
      "href",
      "/blog/resolving-active-conflicts",
    );
    expect(within(grid).queryByText("April 15, 2025")).not.toBeInTheDocument();

    const sources = grid.querySelectorAll(
      "picture source[media='(min-width: 640px)']",
    );
    expect(sources.length).toBe(mockPosts.length);
  });

  it("loads only the Food Not Bombs drawing with the page", () => {
    render(<LearnPage />);
    const drawings = document.querySelectorAll('img[src^="/assets/case-study/"]');
    expect(
      [...drawings].map((drawing) => drawing.getAttribute("loading")),
    ).toEqual(["lazy", "eager", "lazy"]);
  });
});
