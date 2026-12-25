import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HashScroll, {
  scrollHashTargetIntoView,
} from "../../app/(marketing)/_components/HashScroll";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

function mountAskOrganizer(id = "ask-organizer") {
  const section = document.createElement("section");
  section.id = id;
  const scrollIntoView = vi.fn();
  const focus = vi.fn();
  section.scrollIntoView = scrollIntoView;
  section.focus = focus;
  document.body.appendChild(section);
  return { section, scrollIntoView, focus };
}

let pageResized: () => void;

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        pageResized = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("scrollHashTargetIntoView", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
    document.body.innerHTML = "";
  });

  it("scrolls and focuses the Ask an organizer section", () => {
    window.location.hash = "#ask-organizer";
    const section = document.createElement("section");
    section.id = "ask-organizer";
    const scrollIntoView = vi.fn();
    const focus = vi.fn();
    section.scrollIntoView = scrollIntoView;
    section.focus = focus;
    document.body.appendChild(section);

    expect(scrollHashTargetIntoView()).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: "start",
      behavior: "instant",
    });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("does not treat the footer as the hash target", () => {
    window.location.hash = "#ask-organizer";
    const footer = document.createElement("footer");
    footer.id = "footer";
    const scrollIntoView = vi.fn();
    footer.scrollIntoView = scrollIntoView;
    document.body.appendChild(footer);

    expect(scrollHashTargetIntoView()).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("HashScroll", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
    document.body.innerHTML = "";
  });

  it("does not scroll again after a successful land", () => {
    window.location.hash = "#ask-organizer";
    const { scrollIntoView } = mountAskOrganizer();

    render(<HashScroll />);
    const callsAfterLand = scrollIntoView.mock.calls.length;
    expect(callsAfterLand).toBeGreaterThan(0);

    pageResized();
    expect(scrollIntoView).toHaveBeenCalledTimes(callsAfterLand);
  });

  it("goes back to the target when the page above it grows, without taking focus again", () => {
    window.location.hash = "#ask-organizer";
    const { section, scrollIntoView, focus } = mountAskOrganizer();

    render(<HashScroll />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);

    section.getBoundingClientRect = () => ({ top: 290 }) as DOMRect;
    pageResized();
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it.each(["wheel", "touchmove", "pointerdown", "keydown"])(
    "leaves the page alone after a %s",
    (type) => {
      window.location.hash = "#ask-organizer";
      const { section, scrollIntoView } = mountAskOrganizer();

      render(<HashScroll />);
      window.dispatchEvent(new Event(type));
      section.getBoundingClientRect = () => ({ top: 290 }) as DOMRect;
      pageResized();
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    },
  );

  it("does not yank back after the user starts scrolling", () => {
    window.location.hash = "#ask-organizer";

    render(<HashScroll />);
    window.dispatchEvent(new Event("wheel"));

    const { scrollIntoView } = mountAskOrganizer();
    pageResized();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
