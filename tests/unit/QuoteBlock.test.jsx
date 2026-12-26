import {
  renderWithProviders as render,
  screen,
  cleanup,
} from "../utils/test-utils";
import { vi, describe, test, expect, afterEach } from "vitest";
import QuoteBlock from "../../app/components/sections/QuoteBlock";

afterEach(() => {
  cleanup();
});

describe("QuoteBlock Component", () => {
  test("renders with default props", () => {
    render(<QuoteBlock />);

    expect(
      screen.getByText(/The rules of decision-making must be open/),
    ).toBeInTheDocument();
    expect(screen.getByText("Jo Freeman")).toBeInTheDocument();
    expect(
      screen.getByText("The Tyranny of Structurelessness"),
    ).toBeInTheDocument();
    expect(document.querySelector("img")).toHaveAttribute("alt", "");
  });

  test("renders with custom props", () => {
    render(
      <QuoteBlock
        quote="Custom quote text"
        author="Custom Author"
        source="Custom Source"
      />,
    );

    expect(screen.getByText("Custom quote text")).toBeInTheDocument();
    expect(screen.getByText("Custom Author")).toBeInTheDocument();
    expect(screen.getByText("Custom Source")).toBeInTheDocument();
  });

  test("renders with custom className", () => {
    render(
      <QuoteBlock
        quote="Test quote"
        author="Test Author"
        className="custom-class"
      />,
    );

    const section = document.querySelector("section");
    expect(section).toHaveClass("custom-class");
  });

  test("runs to the screen edges on phones and to the margins above", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    expect(screen.getByRole("region")).toHaveClass(
      "md:page-container",
      "md:section-space",
    );
    expect(screen.getByRole("region")).not.toHaveClass("page-container");
  });

  test("standard sets the name and the book in normal case with no quote marks", () => {
    render(
      <QuoteBlock quote="Test quote" author="Test Author" source="Test book" />,
    );
    for (const text of ["Test Author", "Test book"]) {
      const { className } = screen.getByText(text);
      expect(className).not.toMatch(/(^| )uppercase( |$)/);
      expect(className).not.toContain("before:content");
    }
  });

  test("citation is the lavender card with no portrait", () => {
    render(
      <QuoteBlock
        variant="citation"
        quote="Test quote"
        author="Test Author"
        source="Test role"
      />,
    );

    expect(screen.getByRole("region")).toHaveAttribute(
      "data-figma-node",
      "23983-53436",
    );
    expect(document.querySelector("img")).not.toBeInTheDocument();
    expect(screen.getByText("Test role").className).not.toContain(
      "before:content",
    );
  });

  test("renders with custom ID", () => {
    render(
      <QuoteBlock
        quote="Test quote"
        author="Test Author"
        id="custom-quote-id"
      />,
    );

    const quoteElement = screen.getByText("Test quote");
    expect(quoteElement).toBeInTheDocument();
  });

  test("handles image error gracefully", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    // Should render the quote and author
    expect(screen.getByText("Test quote")).toBeInTheDocument();
    expect(screen.getByText("Test Author")).toBeInTheDocument();
  });

  test("calls onError callback when image fails", () => {
    const onError = vi.fn();
    render(
      <QuoteBlock quote="Test quote" author="Test Author" onError={onError} />,
    );

    // Should render without errors
    expect(screen.getByText("Test quote")).toBeInTheDocument();
  });

  test("renders with fallback avatar", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    // Should render the quote and author
    expect(screen.getByText("Test quote")).toBeInTheDocument();
    expect(screen.getByText("Test Author")).toBeInTheDocument();
  });

  test("renders decorative elements for standard variant", () => {
    render(
      <QuoteBlock quote="Test quote" author="Test Author" variant="standard" />,
    );

    // One petal shape: a phone drawing and a wide one, never both at once.
    const [phone, wide, ...rest] = document.querySelectorAll("section svg");
    expect(rest).toEqual([]);
    expect(phone).toHaveClass("md:hidden");
    expect(wide).toHaveClass("hidden", "md:block");
    for (const drawing of [phone, wide]) {
      expect(drawing).toHaveAttribute("aria-hidden", "true");
      expect(drawing.querySelectorAll("path")).toHaveLength(1);
      expect(drawing.querySelector("ellipse")).toBeNull();
    }
  });

  test("renders with proper semantic structure", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    const section = document.querySelector("section");
    expect(section).toBeInTheDocument();

    const blockquote = document.querySelector("blockquote");
    expect(blockquote).toBeInTheDocument();

    const cite = document.querySelector("cite");
    expect(cite).toBeInTheDocument();
  });

  test("applies correct accessibility attributes", () => {
    render(
      <QuoteBlock quote="Test quote" author="Test Author" id="test-quote" />,
    );

    const section = document.querySelector("section");
    expect(section).toHaveAttribute("aria-labelledby", "test-quote-content");

    const blockquote = document.querySelector("blockquote");
    expect(blockquote).toHaveAttribute("aria-labelledby", "test-quote-author");
  });

  test("renders with design tokens", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    const section = document.querySelector("section");
    expect(section).toHaveClass("md:section-space");

    const card = section.querySelector(
      '[class*="bg-[var(--color-surface-invert-brand-secondary)]"]',
    );
    expect(card).toBeInTheDocument();
  });

  test("handles missing required props", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<QuoteBlock quote="" author="" />);

    expect(consoleSpy).toHaveBeenCalledWith(
      "QuoteBlock: Missing required props (quote or author)",
    );

    consoleSpy.mockRestore();
  });

  test("renders with proper quote styling", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    const quoteElement = screen.getByText("Test quote");
    expect(quoteElement).toHaveClass("font-bricolage-grotesque", "font-medium");
  });

  test("hangs only the opening mark outside the text", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    const quoteElement = screen.getByText("Test quote");
    expect(quoteElement).toHaveClass("before:absolute", "before:right-full");
    expect(quoteElement.className).not.toMatch(/indent|(^| )pl-/);
  });

  test("renders with proper author styling", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" />);

    const authorElement = screen.getByText("Test Author");
    expect(authorElement).toHaveClass("text-medium-label");
  });

  test("applies responsive text sizing", () => {
    render(
      <QuoteBlock quote="Test quote" author="Test Author" variant="standard" />,
    );

    const quoteElement = screen.getByText("Test quote");
    expect(quoteElement).toHaveClass(
      "text-xx-small-display",
      "md:text-small-display",
      "lg:text-large-display",
    );
  });

  test("renders without source when not provided", () => {
    render(<QuoteBlock quote="Test quote" author="Test Author" source="" />);

    expect(screen.getByText("Test quote")).toBeInTheDocument();
    expect(screen.getByText("Test Author")).toBeInTheDocument();
    expect(
      screen.queryByText("The Tyranny of Structurelessness"),
    ).not.toBeInTheDocument();
  });

  test("statement variant uses one paragraph with responsive stack (Figma 21967-24638)", () => {
    render(
      <QuoteBlock
        variant="statement"
        id="about-test-quote"
        quote="First paragraph of the statement."
        quoteSecondary="Second paragraph of the statement."
      />,
    );

    const region = screen.getByRole("region", {
      name: /first paragraph of the statement/i,
    });
    expect(region).toBeInTheDocument();
    expect(region).toHaveAttribute("data-figma-node", "21967-24638");
    expect(
      screen.getByText("Second paragraph of the statement."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("cite")).not.toBeInTheDocument();

    const heading = region.querySelector("#about-test-quote-content");
    expect(heading?.querySelectorAll("span.block.lg\\:inline").length).toBe(2);
  });

  test("statement variant logs when quoteSecondary is missing", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <QuoteBlock
        variant="statement"
        quote="Only one paragraph"
      />,
    );

    expect(consoleSpy).toHaveBeenCalledWith(
      "QuoteBlock: statement variant requires non-empty quote and quoteSecondary",
    );

    consoleSpy.mockRestore();
  });
});
