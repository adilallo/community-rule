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

const shell = (label?: string) => (
  <CreateFlowTwoColumnSelectShell
    header={<h1>Heading</h1>}
    lgVerticalAlign="start"
    lgScrollHeaderLabel={label}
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
    const { container } = render(shell("What people will see"));
    const column = container.querySelector('[role="group"]');
    expect(column).toHaveAttribute("aria-label", "What people will see");
    expect(column).toHaveAttribute("tabindex", "0");
    expect(column).toContainElement(screen.getByText("Heading"));
  });

  it("adds no stop when the column fits", () => {
    windowThatFits(true);
    for (const label of ["What people will see", undefined]) {
      const { container, unmount } = render(shell(label));
      expect(container.querySelector("[tabindex]")).toBeNull();
      expect(container.querySelector('[role="group"]')).toBeNull();
      unmount();
    }
  });

  it("names the column after the step's title and leaves the options' width alone", () => {
    windowThatFits(false);
    const { container } = render(shell());
    const column = container.querySelector('[role="group"]');
    expect(column).toHaveAttribute("aria-label", "Heading");
    expect(column).toHaveAttribute("tabindex", "0");
    expect(container.innerHTML).not.toContain("scrollbar-gutter");
  });
});
