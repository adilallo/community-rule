import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Step from "../../app/components/cards/Step";

const defaultProps = { number: 1, text: "Test Card Text" };

function renderCard(props = {}) {
  render(<Step {...defaultProps} {...props} />);
  const text = screen.getByText(props.text ?? "Test Card Text");
  return { text, card: text.parentElement };
}

// Pure presentational; no provider context needed.
describe("Step Component", () => {
  it("renders its number and text", () => {
    const { rerender } = render(<Step {...defaultProps} />);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Test Card Text")).toBeInTheDocument();

    rerender(<Step number={42} text="Different Text" />);
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Different Text")).toBeInTheDocument();
  });

  it("reads the number before the text", () => {
    const { card } = renderCard();
    expect(card).toHaveTextContent("1Test Card Text");
  });

  it("draws a flat white card with an edge for forced colors", () => {
    const { card } = renderCard();
    expect(card).toHaveClass(
      "rounded-[var(--radius-300)]",
      "bg-[var(--color-surface-invert-primary)]",
      "outline-transparent",
    );
    expect(card.className).not.toMatch(/shadow/);
  });

  it("goes from stacked to a row to a tall card when no size is set", () => {
    const { card, text } = renderCard();
    expect(card).toHaveClass(
      "flex-col",
      "gap-[var(--space-400)]",
      "p-[var(--space-500)]",
      "sm:flex-row",
      "sm:items-center",
      "sm:gap-[var(--space-800)]",
      "sm:p-[var(--space-800)]",
      "lg:flex-col",
      "lg:items-end",
      "lg:justify-between",
      "lg:gap-[22px]",
      "lg:min-h-[238px]",
    );
    expect(text).toHaveClass(
      "font-bricolage-grotesque",
      "font-medium",
      "text-[24px]",
      "leading-[32px]",
      "xl:text-[32px]",
      "xl:leading-[36px]",
    );
  });

  it("grows with long text instead of cutting it", () => {
    const { card } = renderCard({ text: "A long step. ".repeat(20).trim() });
    expect(card.className).not.toMatch(/(^|\s)(lg:)?h-\[/);
  });

  it.each([
    ["small", ["flex-col", "gap-[var(--space-400)]", "p-[var(--space-500)]"]],
    ["medium", ["flex-row", "gap-[var(--space-800)]", "p-[var(--space-800)]"]],
    ["large", ["flex-col", "min-h-[238px]", "p-[var(--space-800)]"]],
    ["xlarge", ["flex-col", "min-h-[238px]", "p-[var(--space-800)]"]],
  ])("draws the %s size", (size, classes) => {
    const { card, text } = renderCard({ size });
    expect(card).toHaveClass(...classes);
    expect(text).toHaveClass(
      ...(size === "xlarge"
        ? ["text-[32px]", "leading-[36px]"]
        : ["text-[24px]", "leading-[32px]"]),
    );
  });
});
