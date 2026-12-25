import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

const nav = vi.hoisted(() => ({ pathname: "/learn" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

async function openSite(path: string) {
  // A fresh module stands for a fresh document.
  vi.resetModules();
  const { default: PageHeadingFocus } =
    await import("../../app/(marketing)/_components/PageHeadingFocus");
  const page = () => (
    <>
      <PageHeadingFocus />
      <main id="main-content">
        <h1 key={nav.pathname}>{nav.pathname}</h1>
      </main>
    </>
  );
  const goTo = (next: string) => {
    window.history.pushState(null, "", next);
    nav.pathname = next.split("#")[0];
  };
  goTo(path);
  const { rerender } = render(page());
  return (next: string, back = false) => {
    goTo(next);
    if (back)
      act(() => void window.dispatchEvent(new PopStateEvent("popstate")));
    rerender(page());
  };
}

describe("PageHeadingFocus", () => {
  beforeEach(() => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { name: "http://localhost:3000/learn" } as PerformanceEntry,
    ]);
  });

  it("leaves focus alone on a first load, then moves it to each new heading", async () => {
    const follow = await openSite("/learn");
    expect(document.body).toHaveFocus();
    follow("/about");
    expect(screen.getByRole("heading", { name: "/about" })).toHaveFocus();
    follow("/learn");
    expect(screen.getByRole("heading", { name: "/learn" })).toHaveFocus();
  });

  it("moves focus on the first public page reached from another part of the site", async () => {
    await openSite("/about");
    expect(screen.getByRole("heading", { name: "/about" })).toHaveFocus();
  });

  it("leaves Back and links to a heading alone", async () => {
    const follow = await openSite("/learn");
    follow("/about", true);
    expect(document.body).toHaveFocus();
    follow("/workshops#sign-up");
    expect(document.body).toHaveFocus();
  });
});
