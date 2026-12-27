import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CreateFlowTwoColumnSelectShell } from "../../app/(app)/create/components/CreateFlowTwoColumnSelectShell";
import { CREATE_FLOW_ERROR_HEIGHT } from "../../app/(app)/create/components/createFlowLayoutTokens";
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
  it.each([
    ["center", true],
    ["center-heading", false],
    ["start", false],
  ] as const)("with %s centers the whole step: %s", (align, centered) => {
    windowThatFits(true);
    const { container } = render(
      <CreateFlowTwoColumnSelectShell
        header={<h1>Heading</h1>}
        lgVerticalAlign={align}
        errorHeight="26px"
      >
        <p>Options</p>
      </CreateFlowTwoColumnSelectShell>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue(CREATE_FLOW_ERROR_HEIGHT)).toBe(
      centered ? "26px" : "",
    );
  });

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
    const { container } = render(shell("What people will see"));
    expect(container.querySelector("[tabindex]")).toBeNull();
    expect(container.querySelector('[role="group"]')).toBeNull();
  });

  it("leaves steps without the setting as they were", () => {
    windowThatFits(false);
    const { container } = render(shell());
    expect(container.querySelector("[tabindex]")).toBeNull();
  });
});
