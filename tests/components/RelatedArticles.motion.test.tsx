import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import RelatedArticles from "../../app/components/sections/RelatedArticles";
import type { BlogPost } from "../../lib/content";
import { act, renderWithProviders, screen } from "../utils/test-utils";

const posts: BlogPost[] = ["one", "two", "three"].map((slug) => ({
  slug,
  frontmatter: {
    title: `Article ${slug}`,
    description: "Description",
    author: "Author",
    date: "2025-08-01",
  },
  content: "",
  htmlContent: "",
  filePath: `${slug}.md`,
  lastModified: new Date("2025-08-01"),
}));

describe("RelatedArticles on a phone", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("never moves on by itself", () => {
    renderWithProviders(
      <RelatedArticles relatedPosts={posts} currentPostSlug="current" />,
    );
    const before = screen.getByTestId("related-articles").outerHTML;

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(screen.getByTestId("related-articles").outerHTML).toBe(before);
  });

  it("lets a reader scroll the row to every card", () => {
    renderWithProviders(
      <RelatedArticles relatedPosts={posts} currentPostSlug="current" />,
    );
    const track = screen.getByTestId("related-articles-track");

    expect(track).toHaveClass("overflow-x-auto");
    expect(track.style.transform).toBe("none");
  });
});
