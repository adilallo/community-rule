import React from "react";
import { describe, it, expect, vi } from "vitest";
import RelatedArticles from "../../app/components/sections/RelatedArticles";
import type { BlogPost } from "../../lib/content";
import {
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";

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

vi.mock("../../app/components/content/ContentThumbnailTemplate", () => ({
  default: ({ post }: { post: BlogPost }) => (
    <div data-testid={`thumbnail-${post.slug}`}>
      <a href={`/blog/${post.slug}`}>
        <h3>{post.frontmatter.title}</h3>
      </a>
    </div>
  ),
}));

const mockPosts: BlogPost[] = [
  {
    slug: "article-1",
    frontmatter: {
      title: "Article 1",
      description: "Description 1",
      author: "Author",
      date: "2025-04-10",
    },
    content: "",
    htmlContent: "",
    filePath: "article-1.md",
    lastModified: new Date("2025-04-10"),
  },
  {
    slug: "article-2",
    frontmatter: {
      title: "Article 2",
      description: "Description 2",
      author: "Author",
      date: "2025-04-11",
    },
    content: "",
    htmlContent: "",
    filePath: "article-2.md",
    lastModified: new Date("2025-04-11"),
  },
];

describe("RelatedArticles", () => {
  it("heads the list with its default heading", () => {
    render(<RelatedArticles relatedPosts={mockPosts} currentPostSlug="none" />);
    expect(
      screen.getByRole("heading", { name: "Related articles" }),
    ).toBeVisible();
  });

  it("renders without crashing", () => {
    render(
      <RelatedArticles relatedPosts={mockPosts} currentPostSlug="current" />,
    );
  });

  it("renders related articles", () => {
    render(
      <RelatedArticles relatedPosts={mockPosts} currentPostSlug="current" />,
    );
    expect(screen.getByTestId("thumbnail-article-1")).toBeInTheDocument();
    expect(screen.getByTestId("thumbnail-article-2")).toBeInTheDocument();
  });

  it("filters out current post", () => {
    render(
      <RelatedArticles relatedPosts={mockPosts} currentPostSlug="article-1" />,
    );
    expect(screen.queryByTestId("thumbnail-article-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("thumbnail-article-2")).toBeInTheDocument();
  });

  it("lists the articles without a timer or a drag track", () => {
    render(
      <RelatedArticles relatedPosts={mockPosts} currentPostSlug="current" />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("list")).toHaveClass("page-cols");
    expect(
      screen.queryByTestId("related-articles-track"),
    ).not.toBeInTheDocument();
  });

  it("uses the dark heading on light pages", () => {
    render(
      <RelatedArticles
        relatedPosts={mockPosts}
        currentPostSlug="current"
        palette="inverse"
        heading="More articles"
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "More articles" }),
    ).toHaveClass(
      "font-bricolage-grotesque",
      "text-[var(--color-content-invert-primary)]",
    );
  });

  it("renders nothing when no other article is left", () => {
    render(
      <RelatedArticles
        relatedPosts={mockPosts.slice(0, 1)}
        currentPostSlug="article-1"
      />,
    );
    expect(screen.queryByTestId("related-articles")).not.toBeInTheDocument();
  });
});
