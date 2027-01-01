import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import CaseStudy from "../../../app/components/cards/CaseStudy";

describe("CaseStudy", () => {
  it("renders tile container", () => {
    const { container } = render(
      <CaseStudy surface="blue" imageAlt="Mutual Aid Colorado logo" />,
    );
    expect(container.querySelector('[data-figma-node="21993-32352"]')).toBeTruthy();
  });

  it("renders built-in art when visual is omitted (neutral)", () => {
    render(
      <CaseStudy surface="neutral" imageAlt="Food Not Bombs logo" />,
    );

    expect(
      screen.getByRole("img", { name: "Food Not Bombs logo" }),
    ).toBeTruthy();
  });

  it.each([
    ["blue", "case-study-mutual-aid"],
    ["neutral", "case-study-food-not-bombs"],
    ["rose", "case-study-boulder-county-street-medics"],
  ] as const)(
    "loads the %s drawing as a file once it comes near, not with the page's code",
    (surface, file) => {
      const { container } = render(
        <CaseStudy surface={surface} imageAlt="Logo" />,
      );
      expect(container.querySelector("svg")).toBeNull();
      const drawing = screen.getByRole("img", { name: "Logo" });
      expect(drawing).toHaveAttribute("src", `/assets/case-study/${file}.svg`);
      expect(drawing).toHaveAttribute("loading", "lazy");
      expect(drawing).not.toHaveAttribute("fetchpriority");
    },
  );

  it("loads a drawing with the page when asked to", () => {
    render(<CaseStudy surface="neutral" imageAlt="Logo" isLoadedAtOnce />);
    const drawing = screen.getByRole("img", { name: "Logo" });
    expect(drawing).toHaveAttribute("loading", "eager");
    expect(drawing).toHaveAttribute("fetchpriority", "high");
  });

  it("is silent to a screen reader when the drawing has no name", () => {
    render(<CaseStudy surface="rose" />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("leaves space around the Mutual Aid mark and the medics' badge only", () => {
    const box = (surface: "blue" | "neutral" | "rose") =>
      render(<CaseStudy surface={surface} />).container.querySelector("img")
        ?.parentElement;
    expect(box("blue")).toHaveClass("inset-x-[13.1%]");
    expect(box("rose")).toHaveClass("inset-[6.75%]");
    expect(box("neutral")).toHaveClass("inset-0");
  });
});
