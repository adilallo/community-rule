import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

function mountIncompleteImage() {
  const img = document.createElement("img");
  Object.defineProperty(img, "complete", { get: () => false });
  document.body.appendChild(img);
  return img;
}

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
    const img = mountIncompleteImage();
    const { scrollIntoView } = mountAskOrganizer();

    render(<HashScroll />);
    const callsAfterLand = scrollIntoView.mock.calls.length;
    expect(callsAfterLand).toBeGreaterThan(0);

    img.dispatchEvent(new Event("load"));
    expect(scrollIntoView).toHaveBeenCalledTimes(callsAfterLand);
  });

  it("does not yank back after the user starts scrolling", () => {
    window.location.hash = "#ask-organizer";
    const img = mountIncompleteImage();

    render(<HashScroll />);
    window.dispatchEvent(new Event("wheel"));

    const { scrollIntoView } = mountAskOrganizer();
    img.dispatchEvent(new Event("load"));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
