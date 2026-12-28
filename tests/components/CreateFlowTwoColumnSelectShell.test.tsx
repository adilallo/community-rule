import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CreateFlowTwoColumnSelectShell } from "../../app/(app)/create/components/CreateFlowTwoColumnSelectShell";
import {
  CREATE_FLOW_NOTICES_HEIGHT,
  CREATE_FLOW_NOTICES_ID,
} from "../../app/(app)/create/components/createFlowLayoutTokens";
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
    ["center", false, true],
    ["center-heading", false, false],
    ["start", false, false],
    ["center-heading", true, true],
  ] as const)(
    "with %s, and below lg %s, centers the whole step: %s",
    (align, centeredBelowLg, centered) => {
      windowThatFits(true);
      const notices = document.createElement("div");
      notices.id = CREATE_FLOW_NOTICES_ID;
      document.body.append(notices);
      const { container } = render(
        <CreateFlowTwoColumnSelectShell
          header={<h1>Heading</h1>}
          lgVerticalAlign={align}
          centeredBelowLg={centeredBelowLg}
        >
          <p>Options</p>
        </CreateFlowTwoColumnSelectShell>,
      );
      notices.remove();
      const root = container.firstElementChild as HTMLElement;
      // Only a centered step keeps its height under a message.
      expect(root.style.getPropertyValue(CREATE_FLOW_NOTICES_HEIGHT)).toBe(
        centered ? "0px" : "",
      );
    },
  );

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
