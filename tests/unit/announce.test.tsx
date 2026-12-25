import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LiveRegions from "../../app/_components/LiveRegions";
import { announce, announceFailure } from "../../lib/announce";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const spoken = (root: Element, tone: "polite" | "assertive") =>
  Array.from(
    root.querySelectorAll(`[aria-live="${tone}"] p`),
    (line) => line.textContent,
  );

describe("announce", () => {
  it("writes a result politely and a failure at once", () => {
    const { container } = render(<LiveRegions />);
    announce("Link copied.");
    announceFailure("We couldn’t send it.");
    vi.advanceTimersByTime(100);
    expect(spoken(container, "polite")).toEqual(["Link copied."]);
    expect(spoken(container, "assertive")).toEqual(["We couldn’t send it."]);
  });

  it("writes the same words again, so they are spoken again", () => {
    const { container } = render(<LiveRegions />);
    announce("Link copied.");
    announce("Link copied.");
    vi.advanceTimersByTime(100);
    expect(spoken(container, "polite")).toHaveLength(2);
    vi.advanceTimersByTime(7000);
    expect(spoken(container, "polite")).toEqual([]);
  });

  it("speaks only in the open dialog, and on the page once it closes", () => {
    const page = render(<LiveRegions />);
    const dialog = render(<LiveRegions />);
    announce("Saved.");
    act(() => vi.advanceTimersByTime(100));
    expect(spoken(dialog.container, "polite")).toEqual(["Saved."]);
    expect(spoken(page.container, "polite")).toEqual([]);

    announce("Sent.");
    dialog.unmount();
    vi.advanceTimersByTime(100);
    expect(spoken(page.container, "polite")).toEqual(["Sent."]);
  });
});
