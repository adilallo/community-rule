import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import PageFade from "../../app/(marketing)/_components/PageFade";
import { testPathname } from "../mocks/navigation";

const site = () => (
  <>
    <PageFade />
    <header />
    <main id="main-content" />
  </>
);

function openSite(path: string) {
  testPathname.mockReturnValue(path);
  const { rerender } = render(site());
  return (next: string) => {
    testPathname.mockReturnValue(next);
    rerender(site());
  };
}

describe("PageFade", () => {
  it("fades the page and leaves the header still, but not on a first load", () => {
    const goTo = openSite("/learn");
    expect(screen.getByRole("main")).not.toHaveClass("motion-fade");
    goTo("/about");
    expect(screen.getByRole("main")).toHaveClass("motion-fade");
    expect(screen.getByRole("banner")).not.toHaveClass("motion-fade");
  });

  it.each([
    ["/", "/learn"],
    ["/learn", "/"],
  ])("fades the header too from %s to %s", (from, to) => {
    const goTo = openSite(from);
    goTo(to);
    expect(screen.getByRole("main")).toHaveClass("motion-fade");
    expect(screen.getByRole("banner")).toHaveClass("motion-fade");
  });
});
