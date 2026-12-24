import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CREATE_FLOW_NOTICES_ID } from "../../../app/(app)/create/components/createFlowLayoutTokens";
import { useCenterInCreateFlowMain } from "../../../app/(app)/create/hooks/useCenterInCreateFlowMain";

function Group() {
  const [ref, top] = useCenterInCreateFlowMain<HTMLDivElement>();
  return (
    <div ref={ref} data-height="group">
      {String(top)}
    </div>
  );
}

function showStep(heights: { main: number; group: number; notices?: number }) {
  const heightOf = (element: HTMLElement) =>
    heights[element.dataset.height as keyof typeof heights] ?? 0;
  for (const property of ["offsetHeight", "clientHeight"] as const) {
    vi.spyOn(HTMLElement.prototype, property, "get").mockImplementation(
      // eslint-disable-next-line no-unused-vars -- `this` is the element measured
      function (this: HTMLElement) {
        return heightOf(this);
      },
    );
  }
  return render(
    <>
      <div data-create-flow-main data-height="main">
        <Group />
      </div>
      <div id={CREATE_FLOW_NOTICES_ID} data-height="notices" />
    </>,
  );
}

describe("useCenterInCreateFlowMain", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leaves the same room above and below what fits", () => {
    showStep({ main: 646, group: 570 });
    expect(screen.getByText("38")).toBeInTheDocument();
  });

  it("stays in place when a message above the footer takes some of the step", () => {
    showStep({ main: 556, notices: 90, group: 570 });
    expect(screen.getByText("38")).toBeInTheDocument();
  });

  it("starts what is too tall at the top", () => {
    showStep({ main: 646, group: 647 });
    expect(screen.getByText("null")).toBeInTheDocument();
  });

  it("starts at the top when the whole page scrolls", () => {
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(440);
    showStep({ main: 800, group: 684 });
    expect(screen.getByText("null")).toBeInTheDocument();
  });
});
