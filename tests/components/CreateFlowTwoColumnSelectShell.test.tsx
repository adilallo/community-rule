import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CreateFlowTwoColumnSelectShell } from "../../app/(app)/create/components/CreateFlowTwoColumnSelectShell";
import { renderWithProviders as render, screen } from "../utils/test-utils";

function windowThatFits(fits: boolean) {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(window, "getComputedStyle").mockReturnValue({
    overflowY: "auto",
  } as CSSStyleDeclaration);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    fits ? 400 : 620,
  );
}

const shell = (
  <CreateFlowTwoColumnSelectShell
    header={<h1>Heading</h1>}
    lgVerticalAlign="start"
  >
    <p>Options</p>
  </CreateFlowTwoColumnSelectShell>
);

describe("CreateFlowTwoColumnSelectShell", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("lets the keyboard reach a heading column that does not fit", () => {
    windowThatFits(false);
    const { container } = render(shell);
    const column = container.querySelector('[role="group"]');
    expect(column).toHaveAttribute("aria-label", "Heading");
    expect(column).toHaveAttribute("tabindex", "0");
    expect(column).toContainElement(screen.getByText("Heading"));
  });

  it("adds no stop when the column fits", () => {
    windowThatFits(true);
    const { container } = render(shell);
    expect(container.querySelector("[tabindex]")).toBeNull();
    expect(container.querySelector('[role="group"]')).toBeNull();
  });

  it("scrolls a question and its options as one", () => {
    windowThatFits(false);
    const { container } = render(
      <CreateFlowTwoColumnSelectShell header={<h1>Heading</h1>}>
        <p>Options</p>
      </CreateFlowTwoColumnSelectShell>,
    );
    const scrollers = container.querySelectorAll(
      "[data-create-flow-keep-place-scroll]",
    );
    expect(scrollers).toHaveLength(1);
    expect(scrollers[0]).toContainElement(screen.getByText("Heading"));
    expect(scrollers[0]).toContainElement(screen.getByText("Options"));
    expect(container.querySelector("[tabindex]")).toBeNull();
  });

  it("leaves the heading out of the scroll of a long list", () => {
    windowThatFits(true);
    const { container } = render(shell);
    const scroller = container.querySelector(
      "[data-create-flow-keep-place-scroll]",
    );
    expect(scroller).toContainElement(screen.getByText("Options"));
    expect(scroller).not.toContainElement(screen.getByText("Heading"));
  });
});
