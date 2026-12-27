import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CreateFlowStepShell } from "../../app/(app)/create/components/CreateFlowStepShell";
import {
  CREATE_FLOW_ERROR_HEIGHT,
  CREATE_FLOW_NOTICES_HEIGHT,
  CREATE_FLOW_NOTICES_ID,
} from "../../app/(app)/create/components/createFlowLayoutTokens";
import { renderWithProviders as render, screen } from "../utils/test-utils";

/** A message row of a given height, and a way to change it. */
function noticesOf(height: number) {
  let changed = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const row = document.createElement("div");
  row.id = CREATE_FLOW_NOTICES_ID;
  const offsetHeight = vi.spyOn(row, "offsetHeight", "get");
  offsetHeight.mockReturnValue(height);
  document.body.append(row);
  return {
    disconnect,
    resize(next: number) {
      offsetHeight.mockReturnValue(next);
      changed();
    },
  };
}

const heightKept = (container: HTMLElement) =>
  (container.firstElementChild as HTMLElement).style.getPropertyValue(
    CREATE_FLOW_NOTICES_HEIGHT,
  );

describe("CreateFlowStepShell", () => {
  afterEach(() => {
    document.getElementById(CREATE_FLOW_NOTICES_ID)?.remove();
    vi.unstubAllGlobals();
  });

  it("gives what comes and goes no height in a centered step", () => {
    render(
      <CreateFlowStepShell centered below={<p>Four places</p>}>
        <h1>Heading</h1>
      </CreateFlowStepShell>,
    );
    const slot = screen.getByText("Four places").parentElement?.parentElement;
    expect(slot).toHaveClass("h-0", "relative", "shrink-0");
    expect(slot).not.toContainElement(screen.getByText("Heading"));
  });

  it("keeps the height of the step when a message comes and goes", () => {
    const notices = noticesOf(0);
    const { container, unmount } = render(
      <CreateFlowStepShell centered>
        <h1>Heading</h1>
      </CreateFlowStepShell>,
    );
    expect(heightKept(container)).toBe("0px");
    notices.resize(64);
    expect(heightKept(container)).toBe("64px");
    notices.resize(0);
    expect(heightKept(container)).toBe("0px");
    unmount();
    expect(notices.disconnect).toHaveBeenCalledOnce();
  });

  it("takes the height of an error from the space under the step", () => {
    const step = (errorHeight?: string) => (
      <CreateFlowStepShell centered errorHeight={errorHeight}>
        <h1>Heading</h1>
      </CreateFlowStepShell>
    );
    const { container, rerender } = render(step());
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue(CREATE_FLOW_ERROR_HEIGHT)).toBe("");
    rerender(step("26px"));
    expect(root.style.getPropertyValue(CREATE_FLOW_ERROR_HEIGHT)).toBe("26px");
    rerender(step());
    expect(root.style.getPropertyValue(CREATE_FLOW_ERROR_HEIGHT)).toBe("");
  });

  it("leaves other steps as they were", () => {
    noticesOf(64);
    const { container } = render(
      <CreateFlowStepShell contentTopBelowMd="space-800" className="pb-12">
        <h1>Heading</h1>
      </CreateFlowStepShell>,
    );
    expect(container.firstElementChild).toHaveClass(
      "pt-[var(--space-800)]",
      "pb-12",
    );
    expect(container.firstElementChild).not.toHaveAttribute("style");
    expect(container.firstElementChild?.className).not.toContain("min-h-");
  });
});
