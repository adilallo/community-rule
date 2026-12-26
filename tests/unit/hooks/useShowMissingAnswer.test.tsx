import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CreateFlowContinueAttemptProvider,
  useCreateFlowContinueAttempt,
} from "../../../app/(app)/create/context/CreateFlowContinueAttemptContext";
import { useShowMissingAnswer } from "../../../app/(app)/create/hooks/useShowMissingAnswer";
import { mockReducedMotion } from "../../utils/reducedMotion";

const QUESTIONS = ["kind", "age"];

function Step() {
  const { attempted } = useCreateFlowContinueAttempt();
  const [answered, setAnswered] = useState<string[]>([]);
  const missing = attempted
    ? QUESTIONS.filter((id) => !answered.includes(id))
    : [];
  useShowMissingAnswer(missing);
  return (
    <main>
      {QUESTIONS.map((id) => (
        <div key={id} id={id}>
          <button
            type="button"
            onClick={() => setAnswered((ids) => [...ids, id])}
          >
            {id}
          </button>
          {missing.includes(id) ? <p role="alert">Pick {id}</p> : null}
        </div>
      ))}
    </main>
  );
}

function Next() {
  const { markAttempted } = useCreateFlowContinueAttempt();
  return (
    <button type="button" onClick={markAttempted}>
      Next
    </button>
  );
}

const next = () => fireEvent.click(screen.getByText("Next"));
const main = () => screen.getByRole("main");

/** The step shows 0 to 500; `kind` starts at `kindTop`, `age` at 900. */
function layOut(kindTop: number) {
  Object.defineProperties(main(), {
    scrollHeight: { configurable: true, value: 2000 },
    clientHeight: { configurable: true, value: 500 },
  });
  main().style.overflowY = "auto";
  main().scrollTop = 700;
  main().scrollTo = ((to: ScrollToOptions) => {
    main().scrollTop = to.top ?? 0;
  }) as typeof Element.prototype.scrollTo;
  const place = (element: HTMLElement | null, top: number, height: number) =>
    vi.spyOn(element!, "getBoundingClientRect").mockReturnValue({
      top,
      bottom: top + height,
    } as DOMRect);
  place(main(), 0, 500);
  place(document.getElementById("kind"), kindTop, 120);
  place(document.getElementById("age"), 900, 120);
}

beforeEach(() => {
  mockReducedMotion(true);
  render(
    <CreateFlowContinueAttemptProvider>
      <Step />
      <Next />
    </CreateFlowContinueAttemptProvider>,
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useShowMissingAnswer", () => {
  it("moves a question out of view to 24 below the top, then shows its words", () => {
    layOut(-400);
    next();
    expect(main().scrollTop).toBe(700 - 400 - 24);
    expect(screen.getByText("kind")).toHaveFocus();
    expect(screen.getByText("Pick kind")).toHaveClass("motion-fade-after-move");
    expect(screen.getByText("Pick age")).toHaveClass("motion-fade-after-move");
  });

  it("does not move when the question and its words can be read", () => {
    layOut(100);
    next();
    expect(main().scrollTop).toBe(700);
    expect(screen.getByText("kind")).toHaveFocus();
    expect(screen.getByText("Pick kind")).toHaveClass("motion-fade");
  });

  it("moves when only the red words under the question are out of view", () => {
    layOut(100);
    const measure = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        return this.textContent === "Pick kind"
          ? ({ top: 490, bottom: 510 } as DOMRect)
          : measure.call(this);
      },
    );
    next();
    expect(main().scrollTop).toBe(700 + 100 - 24);
    expect(screen.getByText("Pick kind")).toHaveClass("motion-fade-after-move");
  });

  it("takes about 200 ms for the move", () => {
    mockReducedMotion(false);
    vi.useFakeTimers();
    layOut(-400);
    next();
    act(() => vi.advanceTimersByTime(80));
    expect(main().scrollTop).toBeGreaterThan(276);
    expect(main().scrollTop).toBeLessThan(700);
    act(() => vi.advanceTimersByTime(200));
    expect(main().scrollTop).toBe(276);
  });

  it("goes to the next open question only at the next press", () => {
    layOut(100);
    next();
    fireEvent.click(screen.getByText("kind"));
    expect(main().scrollTop).toBe(700);
    expect(screen.getByText("age")).not.toHaveFocus();

    next();
    expect(screen.getByText("age")).toHaveFocus();
    expect(main().scrollTop).toBe(1500);
    // Already read, so they do not fade a second time.
    expect(screen.getByText("Pick age")).toHaveClass("motion-fade");
  });
});
