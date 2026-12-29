import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import ProportionBar from "../../app/components/progress/ProportionBar";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type ProportionBarProps = React.ComponentProps<typeof ProportionBar>;

const baseProps: ProportionBarProps = {
  progress: "2-1",
};

const config: ComponentTestSuiteConfig<ProportionBarProps> = {
  component: ProportionBar,
  name: "ProportionBar",
  props: baseProps,
  requiredProps: [],
  optionalProps: {
    progress: "3-2",
    className: "custom-class",
  },
  primaryRole: "progressbar",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false, // ProportionBar is not keyboard navigable
    disabledState: false, // ProportionBar doesn't have disabled state
    errorState: false,
  },
};

componentTestSuite<ProportionBarProps>(config);

// Pure presentational; no provider context needed.
describe("ProportionBar (behavioral tests)", () => {
  it("renders proportion bar with correct progress value", () => {
    render(<ProportionBar progress="2-1" />);
    const progressbar = screen.getByRole("progressbar");
    // First section full plus one fifth of the second.
    expect(progressbar).toHaveAttribute("aria-valuenow", "1.2");
    expect(progressbar).toHaveAttribute("aria-valuemin", "0");
    expect(progressbar).toHaveAttribute("aria-valuemax", "3");
  });

  it("applies custom className", () => {
    const { container } = render(<ProportionBar className="custom-class" />);
    expect(container.firstChild).toHaveClass("custom-class");
  });

  it("defaults to progress 3-2 when progress is not specified", () => {
    render(<ProportionBar />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "3");
  });

  it("handles all proportion states correctly", () => {
    // Figma `17790:19708` drew eight parts first; the place question makes nine.
    const testCases = [
      { progress: "1-0" as const, expected: 0 },
      { progress: "1-5" as const, expected: 5 / 9 },
      { progress: "1-9" as const, expected: 1 },
      { progress: "2-0" as const, expected: 1 },
      { progress: "2-3" as const, expected: 1 + 3 / 5 },
      { progress: "2-4" as const, expected: 1 + 4 / 5 },
      { progress: "2-5" as const, expected: 2 },
      { progress: "3-0" as const, expected: 2 },
      { progress: "3-1" as const, expected: 2.5 },
      { progress: "3-2" as const, expected: 3 },
    ];

    testCases.forEach(({ progress, expected }) => {
      const { unmount } = render(<ProportionBar progress={progress} />);
      const progressbar = screen.getByRole("progressbar");
      expect(progressbar).toHaveAttribute("aria-valuenow", String(expected));
      unmount();
    });
  });

  const fills = () =>
    Array.from(screen.getByRole("progressbar").children, (part) =>
      Number(
        (part.firstElementChild as HTMLElement).style.transform.match(
          /^scaleX\((.+)\)$/,
        )?.[1],
      ),
    );

  it("draws no fill until a part is done", () => {
    render(<ProportionBar progress="1-0" />);
    expect(fills()).toEqual([0, 0, 0]);
  });

  it("grows the same fills from one step to the next", () => {
    const { rerender } = render(<ProportionBar progress="1-9" />);
    const drawn = screen.getByRole("progressbar").innerHTML;
    expect(fills()).toEqual([1, 0, 0]);

    rerender(<ProportionBar progress="2-1" />);
    expect(fills()[1]).toBeCloseTo(1 / 5);

    rerender(<ProportionBar progress="1-9" />);
    expect(screen.getByRole("progressbar").innerHTML).toBe(drawn);
  });
});
