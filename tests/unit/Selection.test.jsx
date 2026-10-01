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

  it("renders RECOMMENDED pill when recommended is true", () => {
    render(<Selection {...defaultProps} recommended={true} />);

    expect(screen.getByText("RECOMMENDED")).toBeInTheDocument();
  });

  it("does not render RECOMMENDED pill when recommended is false", () => {
    render(<Selection {...defaultProps} recommended={false} />);

    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();
  });

  it("renders SELECTED pill and inset dashed outline when selected is true", () => {
    render(<Selection {...defaultProps} selected={true} />);

    expect(screen.getByText("SELECTED")).toBeInTheDocument();
    const card = screen.getByRole("button");
    expect(card).toHaveClass("outline-dashed");
    expect(card).toHaveClass("outline-4");
    expect(card).toHaveClass("outline-offset-[-4px]");
  });

  it("applies horizontal layout by default", () => {
    render(<Selection {...defaultProps} />);

    expect(screen.getByText("Label")).toBeInTheDocument();
    expect(screen.getByText("Support text here")).toBeInTheDocument();
  });

  it("applies vertical layout when orientation is vertical", () => {
    render(<Selection {...defaultProps} orientation="vertical" />);

    const card = screen.getByRole("button");
    expect(card).toHaveClass("flex-row");
    expect(card).toHaveAttribute("data-selection-size", "l");
  });

  it("maps size s to a chip with accessible selected state", () => {
    render(
      <Selection
        label="Open membership"
        supportText="Anyone can join"
        size="s"
        selected
      />,
    );

    const chip = screen.getByRole("button", {
      name: "Open membership: Anyone can join",
    });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip).toHaveTextContent("Open membership");
    expect(screen.queryByText("Anyone can join")).not.toBeInTheDocument();
  });

  it("uses size m for compact tiles and exposes aria-pressed", () => {
    render(<Selection {...defaultProps} size="m" selected />);

    const card = screen.getByRole("button");
    expect(card).toHaveAttribute("data-selection-size", "m");
    expect(card).toHaveAttribute("aria-pressed", "true");
  });

  it("does not render a helper icon by default", () => {
    render(<Selection {...defaultProps} orientation="vertical" />);

    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  it("renders a helper icon when showInfoIcon is true", () => {
    render(
      <Selection
        {...defaultProps}
        orientation="vertical"
        showInfoIcon={true}
      />,
    );

    expect(screen.getByText("?")).toBeInTheDocument();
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
