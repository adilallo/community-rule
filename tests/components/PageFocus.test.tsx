import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PageFocus from "../../app/_components/PageFocus";
import { testPathname } from "../mocks/navigation";

function Site({ children }: { children: ReactNode }) {
  return (
    <>
      <PageFocus />
      <button type="button">Menu</button>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </>
  );
}

beforeEach(() => {
  testPathname.mockReturnValue("/");
});

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("PageFocus", () => {
  it("leaves focus alone on the first load", () => {
    render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    expect(document.body).toHaveFocus();
  });

  it("moves focus to the heading of the next page without scrolling", () => {
    const { rerender } = render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    screen.getByRole("button", { name: "Menu" }).focus();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    testPathname.mockReturnValue("/learn");
    rerender(
      <Site>
        <h1 key="learn">Learn</h1>
      </Site>,
    );
    expect(screen.getByRole("heading", { name: "Learn" })).toHaveFocus();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });

  it("does nothing when only the query or the hash changes", () => {
    const page = (
      <Site>
        <h1>Home</h1>
      </Site>
    );
    const { rerender } = render(page);
    window.location.hash = "faq";
    rerender(page);
    expect(document.body).toHaveFocus();
  });

  it("leaves a link to a place on the page to its own focus", () => {
    const { rerender } = render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    window.location.hash = "faq";
    testPathname.mockReturnValue("/learn");
    rerender(
      <Site>
        <h1>Learn</h1>
      </Site>,
    );
    expect(document.body).toHaveFocus();
  });

  it.each([
    ["/learn", false],
    ["/create/community-size", true],
  ])("after Back to %s, focus on the heading: %s", (path, focused) => {
    const { rerender } = render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    window.history.replaceState(null, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
    testPathname.mockReturnValue(path);
    rerender(
      <Site>
        <h1 key="back">Back</h1>
      </Site>,
    );
    expect(document.activeElement?.tagName).toBe(focused ? "H1" : "BODY");

    testPathname.mockReturnValue("/about");
    rerender(
      <Site>
        <h1 key="about">About</h1>
      </Site>,
    );
    expect(screen.getByRole("heading", { name: "About" })).toHaveFocus();
  });

  it("leaves focus where the page itself put it", () => {
    const { rerender } = render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    testPathname.mockReturnValue("/create");
    rerender(
      <Site>
        <h1>Name</h1>
        <input key="name" autoFocus />
      </Site>,
    );
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("waits for a heading that comes later, until the reader acts", async () => {
    const { rerender } = render(
      <Site>
        <h1>Home</h1>
      </Site>,
    );
    testPathname.mockReturnValue("/learn");
    rerender(<Site>Loading</Site>);
    expect(document.body).toHaveFocus();
    await act(async () =>
      rerender(
        <Site>
          <h1>Learn</h1>
        </Site>,
      ),
    );
    expect(screen.getByRole("heading")).toHaveFocus();

    screen.getByRole("heading").blur();
    testPathname.mockReturnValue("/blog");
    rerender(<Site>Loading</Site>);
    window.dispatchEvent(new Event("keydown"));
    await act(async () =>
      rerender(
        <Site>
          <h1>Blog</h1>
        </Site>,
      ),
    );
    expect(document.body).toHaveFocus();
  });
});
