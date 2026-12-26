import React from "react";
import { screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders as render } from "../utils/test-utils";
import ContentBanner from "../../app/components/sections/ContentBanner";
import { getAllBlogPosts, type BlogPost } from "../../lib/content";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children?: React.ReactNode;
    href?: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("../../lib/assetUtils", async (importOriginal) => {
  const actual =
    (await importOriginal()) as typeof import("../../lib/assetUtils");
  return {
    ...actual,
    getAssetPath: vi.fn((asset: string) =>
      asset.startsWith("/") ? asset : `/${asset}`,
    ),
  };
});

const mockPost: BlogPost = {
  slug: "test-article",
  frontmatter: {
    title: "Test Article",
    description: "Test description",
    author: "Test Author",
    date: "2025-04-15",
  },
  content: "",
  htmlContent: "",
  filePath: "test-article.md",
  lastModified: new Date("2025-04-15"),
};

// Pure presentational; no provider context needed.
describe("ContentBanner", () => {
  it("renders without crashing", () => {
    render(<ContentBanner post={mockPost} />);
  });

  it("renders article title", () => {
    render(<ContentBanner post={mockPost} />);
    expect(
      screen.getByRole("heading", { name: "Test Article" }),
    ).toBeInTheDocument();
  });

  it.each(getAllBlogPosts().map((post) => [post.slug, post] as const))(
    "%s has its title as the h1",
    (_slug, post) => {
      render(<ContentBanner post={post} />);
      expect(
        screen.getByRole("heading", { level: 1, name: post.frontmatter.title }),
      ).toBeVisible();
    },
  );

  it("renders article description", () => {
    render(<ContentBanner post={mockPost} />);
    expect(screen.getByText("Test description")).toBeInTheDocument();
  });

  it("renders article banner with the phone art under the text and the section art behind it from sm2", () => {
    const { container } = render(
      <ContentBanner
        post={{
          ...mockPost,
          slug: "digital-mediation-and-the-death-of-nuance",
          frontmatter: {
            ...mockPost.frontmatter,
            thumbnail: {
              vertical:
                "digital-mediation-and-the-death-of-nuance-vertical.svg",
              horizontal:
                "digital-mediation-and-the-death-of-nuance-horizontal.svg",
            },
          },
        }}
      />,
    );

    const banner = container.querySelector('[data-node-id="19189:9053"]');
    expect(banner).toBeInTheDocument();

    const horizontalBackground = container.querySelector(
      '[data-name="ContentBannerBackgroundHorizontal"]',
    );
    expect(horizontalBackground).toHaveClass(
      "relative",
      "order-last",
      "sm2:hidden",
    );
    expect(horizontalBackground?.querySelector("img")).toHaveAttribute(
      "src",
      "/content/blog/digital-mediation-and-the-death-of-nuance-horizontal.svg",
    );

    const sectionBackground = container.querySelector(
      '[data-name="ContentBannerBackgroundSection"]',
    );
    expect(sectionBackground).toHaveClass(
      "absolute",
      "inset-0",
      "hidden",
      "sm2:block",
    );
    expect(sectionBackground?.querySelector("img")).toHaveAttribute(
      "src",
      "/content/blog/digital-mediation-and-the-death-of-nuance-section.svg",
    );

    const copyColumn = container.querySelector('[data-node-id="19189:9010"]');
    expect(copyColumn).toHaveClass(
      "md:max-w-[280px]",
      "lg:max-w-[365px]",
      "xl:max-w-[520px]",
    );
    expect(copyColumn).not.toHaveClass("h-[160px]");
  });

  it("renders useCase variant rule preview as link when href is set", () => {
    const { container } = render(
      <ContentBanner
        post={mockPost}
        variant="useCase"
        rulePreview={{
          title: "Sample Operating Manual",
          description: "Governance preview for the case study.",
          backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
          iconPath: "assets/case-study/case-study-mutual-aid.svg",
          href: "/use-cases/mutual-aid-colorado/rule",
        }}
      />,
    );

    const link = screen.getByRole("link", {
      name: /view sample operating manual community rule/i,
    });
    expect(link).toHaveAttribute("href", "/use-cases/mutual-aid-colorado/rule");
    expect(container.querySelector(".pointer-events-none")).toBeNull();
    expect(link.querySelector("img")).toHaveClass(
      "md:max-lg:bg-[var(--color-gray-000)]",
    );
  });

  it.each([
    ["a disc", true],
    ["a square", false],
  ])("puts a story logo on %s of white when iconRound is %s", (_, round) => {
    render(
      <ContentBanner
        post={mockPost}
        variant="useCase"
        rulePreview={{
          title: "Sample Operating Manual",
          description: "Governance preview for the case study.",
          backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
          iconPath: "assets/case-study/case-study-mutual-aid.svg",
          iconRound: round,
          href: "/use-cases/mutual-aid-colorado/rule",
        }}
      />,
    );

    const logo = screen
      .getByRole("link", { name: /view sample operating manual/i })
      .querySelector("img");
    expect(logo?.classList.contains("md:max-lg:rounded-full")).toBe(round);
  });

  it("puts nothing white behind a white story logo", () => {
    render(
      <ContentBanner
        post={mockPost}
        variant="useCase"
        rulePreview={{
          title: "Sample Operating Manual",
          description: "Governance preview for the case study.",
          backgroundColor: "bg-[var(--color-surface-default-brand-mutual-aid)]",
          iconPath: "assets/case-study/case-study-mutual-aid.svg",
          iconWhite: true,
          href: "/use-cases/mutual-aid-colorado/rule",
        }}
      />,
    );

    const logo = screen
      .getByRole("link", { name: /view sample operating manual/i })
      .querySelector("img");
    expect(logo).not.toHaveClass("md:max-lg:bg-[var(--color-gray-000)]");
    expect(logo).toHaveClass("print:invert");
  });

  it("renders useCase variant with ContentContainer copy and rule preview", () => {
    const { container } = render(
      <ContentBanner
        post={mockPost}
        variant="useCase"
        rulePreview={{
          title: "Sample Operating Manual",
          description: "Governance preview for the case study.",
          backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
          iconPath: "assets/case-study/case-study-mutual-aid.svg",
        }}
      />,
    );

    const title = screen.getByRole("heading", {
      level: 1,
      name: "Test Article",
    });
    expect(title).toBeInTheDocument();
    expect(title).toHaveClass(
      "text-xx-small-display",
      "lg:text-medium-display",
    );
    expect(title).not.toHaveClass("xl:text-x-large-display");
    expect(screen.getByText("Sample Operating Manual")).toBeInTheDocument();
    const copyColumn = container.querySelector('[data-node-id="19189:9171"]');
    expect(copyColumn).toHaveClass("max-w-[189px]", "lg:max-w-[368px]");
    expect(copyColumn).not.toHaveClass("max-w-[365px]");
    const copyLockup = title.closest("div.relative.z-20");
    expect(copyLockup).toHaveStyle({ width: "100%" });
    const bannerRow = container.querySelector(
      '[data-figma-node="22015:42621"]',
    );
    expect(bannerRow).toBeInTheDocument();
    expect(bannerRow).toHaveClass("page-container", "md:flex-row");
  });

  it("renders the guide variant with its art behind the text", () => {
    const { container } = render(
      <ContentBanner post={mockPost} variant="guide" artSrc="/art.webp" />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Test Article" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Test description")).toBeInTheDocument();
    expect(screen.queryByText("Test Author")).not.toBeInTheDocument();

    const art = container.querySelector("img");
    expect(art).toHaveAttribute("src", "/art.webp");
    expect(art).toHaveAttribute("alt", "");
  });

  it("shows only the updated line under the guide text", () => {
    render(
      <ContentBanner
        post={mockPost}
        variant="guide"
        updatedLabel="Last updated August 15, 2026."
      />,
    );

    expect(
      screen.getByText("Last updated August 15, 2026."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Test Author")).not.toBeInTheDocument();
  });
});
