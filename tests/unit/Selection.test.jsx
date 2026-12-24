import {
  renderWithProviders as render,
  screen,
  fireEvent,
} from "../utils/test-utils";
import { describe, it, expect, vi } from "vitest";
import Selection from "../../app/components/cards/Selection";

describe("Selection Component", () => {
  const defaultProps = {
    label: "Label",
    supportText: "Support text here",
    orientation: "horizontal",
  };

  it("renders label and supportText", () => {
    render(<Selection {...defaultProps} />);

    expect(screen.getByText("Label")).toBeInTheDocument();
    expect(screen.getByText("Support text here")).toBeInTheDocument();
  });

  it("renders RECOMMENDED pill when hasRecommendedTag is true", () => {
    render(<Selection {...defaultProps} hasRecommendedTag />);

    expect(screen.getByText("RECOMMENDED")).toBeInTheDocument();
  });

  it("does not render RECOMMENDED pill when hasRecommendedTag is false", () => {
    render(<Selection {...defaultProps} hasRecommendedTag={false} />);

    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();
  });

  it("shows one tag at a time, with Selected first", () => {
    render(<Selection {...defaultProps} hasRecommendedTag selected />);

    expect(screen.getByText("SELECTED")).toBeInTheDocument();
    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();
  });

  it("draws one dashed edge around a selected card", () => {
    const { container } = render(<Selection {...defaultProps} selected />);

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
    const edges = container.querySelectorAll("svg rect");
    expect(edges).toHaveLength(1);
    expect(edges[0]).toHaveAttribute("stroke-dasharray", "3 12");
    expect(screen.getByRole("button").className).not.toMatch(/hover:outline/);
  });

  it("shows the pale hover edge only while the card can be picked", () => {
    const hoverEdge =
      "hover:outline-[var(--color-border-default-brand-primary)]";
    const { rerender } = render(<Selection {...defaultProps} />);
    expect(screen.getByRole("button")).toHaveClass(hoverEdge);

    rerender(<Selection {...defaultProps} disabled />);
    expect(screen.getByRole("button")).not.toHaveClass(hoverEdge);
  });

  it("keeps the row label larger than the tile label", () => {
    const { rerender } = render(<Selection {...defaultProps} />);
    expect(screen.getByText("Label").parentElement).toHaveClass(
      "text-medium-paragraph",
    );

    rerender(<Selection {...defaultProps} orientation="vertical" />);
    expect(screen.getByText("Label").parentElement).toHaveClass(
      "text-small-paragraph",
    );
  });

  it("shows the help icon on rows only when asked", () => {
    const { container, rerender } = render(<Selection {...defaultProps} />);
    expect(container.querySelector("svg")).toBeNull();

    rerender(<Selection {...defaultProps} hasHelpIcon />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("describes the card with its status line", () => {
    render(<Selection {...defaultProps} statusLine="Covers voice and chat" />);

    expect(screen.getByRole("button")).toHaveAccessibleDescription(
      "Covers voice and chat",
    );
  });

  it("ignores presses and leaves the tab order when disabled", () => {
    const handleClick = vi.fn();
    render(<Selection {...defaultProps} disabled onClick={handleClick} />);

    const card = screen.getByRole("button");
    fireEvent.click(card);
    fireEvent.keyDown(card, { key: "Enter" });
    expect(handleClick).not.toHaveBeenCalled();
    expect(card).toHaveAttribute("aria-disabled", "true");
    expect(card).toHaveAttribute("tabIndex", "-1");
  });

  it("handles click events", () => {
    const handleClick = vi.fn();
    render(<Selection {...defaultProps} onClick={handleClick} />);

    const card = screen.getByRole("button");
    fireEvent.click(card);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("handles keyboard events", () => {
    const handleClick = vi.fn();
    render(<Selection {...defaultProps} onClick={handleClick} />);

    const card = screen.getByRole("button");

    fireEvent.keyDown(card, { key: "Enter" });
    expect(handleClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: " " });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  it("renders with custom className", () => {
    const customClass = "custom-card";
    render(<Selection {...defaultProps} className={customClass} />);

    const card = screen.getByRole("button");
    expect(card).toHaveClass(customClass);
  });

  it("renders with proper accessibility attributes", () => {
    render(<Selection {...defaultProps} />);

    const card = screen.getByRole("button");
    expect(card).toHaveAttribute("aria-label", "Label: Support text here");
    expect(card).toHaveAttribute("tabIndex", "0");
  });

  it("renders without supportText", () => {
    render(<Selection label="Label only" orientation="horizontal" />);

    expect(screen.getByText("Label only")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-label",
      "Label only",
    );
  });
});
