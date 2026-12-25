import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CREATE_FLOW_NOTICES_ID } from "../../../app/(app)/create/components/createFlowLayoutTokens";
import { useCenterInCreateFlowMain } from "../../../app/(app)/create/hooks/useCenterInCreateFlowMain";

function Cards() {
  const [ref, lower] = useCenterInCreateFlowMain<HTMLDivElement>();
  return (
    <div ref={ref} style={{ marginTop: lower ?? undefined }} data-part="cards">
      {String(lower)}
    </div>
  );
}

const BAR = 72;

/** A step whose title ends at 87 below the top bar. */
function showStep({
  main,
  cards,
  cardsStart = 135,
  notices = 0,
  scrolled = 0,
}: {
  main: number;
  cards: number;
  cardsStart?: number;
  notices?: number;
  scrolled?: number;
}) {
  const heights: Record<string, number> = { main, notices };
  for (const property of ["offsetHeight", "clientHeight"] as const) {
    vi.spyOn(HTMLElement.prototype, property, "get").mockImplementation(
      // eslint-disable-next-line no-unused-vars -- `this` is the element measured
      function (this: HTMLElement) {
        return heights[this.dataset.part ?? ""] ?? 0;
      },
    );
  }
  vi.spyOn(Element.prototype, "scrollTop", "get").mockReturnValue(scrolled);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    // eslint-disable-next-line no-unused-vars -- `this` is the element measured
    function (this: Element) {
      const top = BAR - scrolled;
      if (this.matches("h1")) return new DOMRect(0, top + 43, 700, 44);
      if (this.matches("[data-part=cards]")) {
        const margin = parseFloat((this as HTMLElement).style.marginTop) || 0;
        return new DOMRect(0, top + cardsStart + margin, 700, cards);
      }
      return new DOMRect(0, BAR, 700, main);
    },
  );
  return render(
    <>
      <div data-create-flow-main data-part="main">
        <h1>How do you decide?</h1>
        <Cards />
      </div>
      <div id={CREATE_FLOW_NOTICES_ID} data-part="notices" />
    </>,
  );
}

describe("useCenterInCreateFlowMain", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leaves the same room under the title and above the footer", () => {
    // 700 - 87 - 400 leaves 213, so 106.5 on each side, 48 of it there already.
    showStep({ main: 700, cards: 400 });
    expect(screen.getByText("58.5")).toBeInTheDocument();
  });

  it("stays in place when a message above the footer takes some of the step", () => {
    showStep({ main: 610, notices: 90, cards: 400 });
    expect(screen.getByText("58.5")).toBeInTheDocument();
  });

  it("stays in place when the step is scrolled", () => {
    showStep({ main: 610, notices: 90, cards: 400, scrolled: 30 });
    expect(screen.getByText("58.5")).toBeInTheDocument();
  });

  it("keeps the least room under the title when there is less above the footer", () => {
    showStep({ main: 700, cards: 540 });
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("does not center what is too tall", () => {
    showStep({ main: 700, cards: 566 });
    expect(screen.getByText("null")).toBeInTheDocument();
  });

  it("does not center what stands beside the title", () => {
    showStep({ main: 700, cards: 400, cardsStart: 40 });
    expect(screen.getByText("null")).toBeInTheDocument();
  });

  it("does not center when the whole page scrolls", () => {
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(440);
    showStep({ main: 800, cards: 400 });
    expect(screen.getByText("null")).toBeInTheDocument();
  });
});
