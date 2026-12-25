import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen, cleanup } from "@testing-library/react";
import { describe, test, expect, afterEach } from "vitest";
import { renderWithProviders as render } from "../utils/test-utils";
import LogoWall from "../../app/components/sections/LogoWall";

afterEach(() => {
  cleanup();
});
describe("LogoWall Component", () => {
  test("shows six different groups, each named and with its own picture", () => {
    render(<LogoWall />);

    const marks = screen.getAllByRole("img");
    expect(marks.map((mark) => mark.getAttribute("alt"))).toEqual([
      "Food Not Bombs",
      "START.COOP",
      "Metagov",
      "Boulder County Street Medics",
      "Mutual Aid Colorado",
      "University of Colorado Boulder",
    ]);

    const files = marks.map((mark) => mark.getAttribute("src"));
    expect(files[4]).toBe("/assets/logos/partners/mutual-aid-colorado.svg");
    const drawings = files.map((file) =>
      readFileSync(join("public", file), "utf8"),
    );
    expect(new Set(drawings).size).toBe(6);
  });

  test("renders with custom logos", () => {
    const customLogos = [
      {
        src: "assets/custom1.png",
        alt: "Custom Logo 1",
        size: "h-8",
      },
      {
        src: "assets/custom2.png",
        alt: "Custom Logo 2",
        size: "h-10",
      },
    ];

    render(<LogoWall logos={customLogos} />);

    expect(screen.getByAltText("Custom Logo 1")).toBeInTheDocument();
    expect(screen.getByAltText("Custom Logo 2")).toBeInTheDocument();
    expect(screen.queryByAltText("Food Not Bombs")).not.toBeInTheDocument();
  });

  test("applies correct CSS classes", () => {
    render(<LogoWall />);

    const section = document.querySelector("section");
    expect(section).toHaveClass(
      "bg-[var(--color-surface-default-primary)]",
      "page-container",
    );
  });

  test("grows its own vertical padding with the page", () => {
    render(<LogoWall />);

    const section = document.querySelector("section");
    expect(section).toHaveClass(
      "py-[var(--space-800)]",
      "lg:py-[var(--space-1200)]",
      "xl:py-[var(--space-1800)]",
    );
  });

  test("lays the marks out in two columns, then three, then one row", () => {
    render(<LogoWall />);

    expect(document.querySelector("section .grid")).toHaveClass(
      "grid-cols-2",
      "sm:grid-cols-3",
      "md:flex",
      "md:justify-between",
    );
  });

  test("renders logos with correct attributes", () => {
    render(<LogoWall />);

    const foodNotBombsLogo = screen.getByAltText("Food Not Bombs");
    expect(foodNotBombsLogo).toHaveAttribute(
      "src",
      "/assets/logos/partners/food-not-bombs.svg",
    );
    expect(foodNotBombsLogo).toHaveClass(
      "h-[48px]",
      "lg:h-[60px]",
      "xl:h-[74.6px]",
    );
  });

  test("handles empty logos array", () => {
    render(<LogoWall logos={[]} />);

    expect(screen.getByAltText("Food Not Bombs")).toBeInTheDocument();
  });

  test("does not apply hover effects on partner logos", () => {
    render(<LogoWall />);

    expect(document.querySelectorAll('[class*="hover:opacity"]').length).toBe(
      0,
    );
    expect(document.querySelectorAll('[class*="hover:scale"]').length).toBe(0);
  });

  test("renders with proper semantic structure and no heading", () => {
    render(<LogoWall />);

    const section = document.querySelector("section");
    expect(section).toBeInTheDocument();
    expect(
      screen.queryByText("Trusted by leading cooperators"),
    ).not.toBeInTheDocument();
  });

  test("renders partner logos at Figma 60% opacity", () => {
    render(<LogoWall />);

    expect(
      document.querySelectorAll('[class*="opacity-60"]').length,
    ).toBeGreaterThan(0);
  });

  test("renders with proper image optimization", () => {
    render(<LogoWall />);

    const logos = screen.getAllByRole("img");
    logos.forEach((logo) => {
      expect(logo).toBeInTheDocument();
    });
  });

  test("marks the section with the Figma node id", () => {
    render(<LogoWall />);

    expect(
      document.querySelector('[data-figma-node="18483-18425"]'),
    ).toBeInTheDocument();
  });
});
