import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createEvent, fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { mockReducedMotion } from "../utils/reducedMotion";
import Create from "../../app/components/modals/Create";
import Login from "../../app/components/modals/Login";

const dialog = (isOpen: boolean, text = "Our words") => (
  <Create isOpen={isOpen} onClose={() => {}} title="Signal">
    <label htmlFor="field">Field</label>
    <textarea id="field" name="field" defaultValue={text} />
    <p role="status">Saved</p>
  </Create>
);

const copies = () => document.querySelectorAll("body > .motion-leave");

describe("A dialog that closes", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("leaves a copy that fades for 150 ms and is then gone", () => {
    const { rerender } = renderWithProviders(dialog(true));
    expect(copies()).toHaveLength(0);
    rerender(dialog(false));
    expect(copies()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(149));
    expect(copies()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(copies()).toHaveLength(0);
  });

  it("leaves none in Strict Mode while it is open", () => {
    renderWithProviders(<StrictMode>{dialog(true)}</StrictMode>);
    expect(copies()).toHaveLength(0);
  });

  it("leaves one when its page leaves with it", () => {
    const { unmount } = renderWithProviders(dialog(true));
    unmount();
    expect(copies()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(150));
    expect(copies()).toHaveLength(0);
  });

  it("keeps typed words in the copy, and nothing that can be found", () => {
    const { rerender } = renderWithProviders(dialog(true));
    fireEvent.change(screen.getByLabelText("Field"), {
      target: { value: "Typed words" },
    });
    rerender(dialog(false));

    const [copy] = copies();
    expect(copy.querySelector("textarea")).toHaveValue("Typed words");
    expect(copy).toHaveAttribute("inert");
    expect(copy).toHaveAttribute("aria-hidden", "true");
    expect(
      copy.querySelectorAll("[id], [name], [role], [aria-live], [aria-label]"),
    ).toHaveLength(0);
    act(() => vi.advanceTimersByTime(150));
  });

  it("leaves no copy with reduced motion", () => {
    mockReducedMotion(true);
    const { rerender } = renderWithProviders(dialog(true));
    rerender(dialog(false));
    expect(copies()).toHaveLength(0);
  });

  it("leaves no copy of the login page", () => {
    const { unmount } = renderWithProviders(
      <Login
        isOpen
        onClose={() => {}}
        usePortal={false}
        backdropVariant="solid"
      >
        <p>Log in</p>
      </Login>,
    );
    unmount();
    expect(copies()).toHaveLength(0);
  });
});

describe("A double tap on the button that opens a dialog", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** The frame stays in the page while it is closed, long before the tap. */
  const openDialog = () => {
    const onClose = vi.fn();
    const words = (isOpen: boolean) => (
      <Create isOpen={isOpen} onClose={onClose} title="Signal">
        Our words
      </Create>
    );
    const { rerender } = renderWithProviders(words(false));
    act(() => vi.advanceTimersByTime(5000));
    rerender(words(true));
    return onClose;
  };

  const press = (pointerType: string) => {
    const scrim = screen.getByRole("dialog").parentElement!;
    for (const start of [createEvent.pointerDown, createEvent.pointerUp]) {
      // jsdom has no PointerEvent, so the type of pointer has to be added.
      const event = start(scrim);
      Object.defineProperty(event, "pointerType", { value: pointerType });
      fireEvent(scrim, event);
    }
    fireEvent.click(scrim, { detail: 1 });
  };

  it.each([false, true])(
    "leaves it open, with reduced motion %s",
    (reduced) => {
      mockReducedMotion(reduced);
      const onClose = openDialog();
      act(() => vi.advanceTimersByTime(349));
      press("touch");
      expect(onClose).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      press("touch");
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("does not hold up a mouse, Escape or the close button", () => {
    const onClose = openDialog();
    press("mouse");
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe("A dialog with several sections", () => {
  const section = (name: string, autoFocus = false) => (
    <Create
      isOpen
      onClose={() => {}}
      title={name}
      section={name}
      otherSections={[{ title: "Other", children: <p>Other words</p> }]}
    >
      <input aria-label={name} autoFocus={autoFocus} />
    </Create>
  );

  it("fades in the section, but not the first one", () => {
    const { rerender } = renderWithProviders(section("One"));
    const faded = () =>
      screen.getByRole("dialog").querySelectorAll(".motion-fade");
    expect(faded()).toHaveLength(0);
    rerender(section("Two"));
    expect(faded()).toHaveLength(2);
    expect(faded()[0]).toHaveTextContent("Two");
    rerender(section("One"));
    expect(faded()).toHaveLength(2);
  });

  it("takes the other sections out again once they are measured", () => {
    renderWithProviders(section("One"));
    expect(screen.queryByText("Other words")).not.toBeInTheDocument();
  });

  it("opens with the height of the tallest one", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      // eslint-disable-next-line no-unused-vars -- `this` is the element measured
      function (this: HTMLElement) {
        if (this.getAttribute("role") === "dialog") return 400;
        if (!this.hasAttribute("data-dialog-body")) return 0;
        return this.textContent?.includes("Other words") ? 500 : 250;
      },
    );
    renderWithProviders(section("One"));
    expect(
      screen.getByRole("dialog").style.getPropertyValue("--dialog-height"),
    ).toBe("650px");
    vi.restoreAllMocks();
  });
});
