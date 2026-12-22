import { afterEach, describe, expect, it, vi } from "vitest";
import { scrollHashTargetIntoView } from "../../app/(marketing)/_components/HashScroll";

describe("scrollHashTargetIntoView", () => {
  afterEach(() => {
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
