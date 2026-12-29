import { type ReactNode, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CreateFlowStepArrival } from "../../app/(app)/create/components/CreateFlowStepArrival";
import { useKeptSeeAll } from "../../app/(app)/create/hooks/useKeptSeeAll";
import type { CreateFlowReviewReturnTarget } from "../../app/(app)/create/utils/flowSteps";
import { setComingBack } from "../../app/(app)/create/utils/stepPlace";

const REVIEW = "/create/review";
const NAME = "/create/community-name";

function Step({
  path,
  returnTo = null,
  children,
}: {
  path: string;
  returnTo?: CreateFlowReviewReturnTarget | null;
  children: ReactNode;
}) {
  const mainRef = useRef<HTMLElement>(null);
  return (
    <>
      <main ref={mainRef} data-create-flow-main="" tabIndex={-1}>
        <div key={path}>{children}</div>
      </main>
      <CreateFlowStepArrival
        mainRef={mainRef}
        pathname={path}
        reviewReturnTarget={returnTo}
      />
    </>
  );
}

const card = (name: string) => (
  <>
    <h1>Community card</h1>
    <button type="button" id="card-size">
      <span>12 people</span>
    </button>
    <button type="button" id="card-name">
      <span>{name}</span>
    </button>
  </>
);

const nameField = <input aria-label="Name" />;
const main = () => screen.getByRole("main");

afterEach(() => {
  cleanup();
  setComingBack(false);
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

describe("CreateFlowStepArrival", () => {
  it("leaves the first page alone and fades in the next one from the top", () => {
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(main()).not.toHaveClass("motion-step");

    main().scrollTop = 300;
    view.rerender(<Step path={NAME}>{nameField}</Step>);
    expect(main()).toHaveClass("motion-step");
    expect(main().scrollTop).toBe(0);
  });

  it("puts a page back where it was after Back, with focus on what was pressed", () => {
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    main().scrollTop = 300;
    fireEvent.click(screen.getByText("Oak Court"));
    view.rerender(<Step path={NAME}>{nameField}</Step>);

    setComingBack(true);
    view.rerender(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(main().scrollTop).toBe(300);
    expect(screen.getByRole("button", { name: "Oak Court" })).toHaveFocus();
    expect(main()).toHaveClass("motion-step");
  });

  it("finds a pressed button that has no id of its own", () => {
    const list = (
      <>
        <button type="button">Remove</button>
        <button type="button">Remove</button>
      </>
    );
    const view = render(<Step path={REVIEW}>{list}</Step>);
    fireEvent.click(screen.getAllByRole("button")[1]);
    view.rerender(<Step path={NAME}>{nameField}</Step>);
    setComingBack(true);
    view.rerender(<Step path={REVIEW}>{list}</Step>);
    expect(screen.getAllByRole("button")[1]).toHaveFocus();
  });

  it("opens at the top when the same page is reached by going on", () => {
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    main().scrollTop = 300;
    view.rerender(<Step path={NAME}>{nameField}</Step>);
    view.rerender(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(main().scrollTop).toBe(0);
  });

  it("fades only the changed words after an edit", () => {
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    main().scrollTop = 300;
    view.rerender(
      <Step path={NAME} returnTo="review">
        {nameField}
      </Step>,
    );
    main().classList.remove("motion-step");
    view.rerender(<Step path={REVIEW}>{card("Oak Yard")}</Step>);

    expect(main().scrollTop).toBe(300);
    expect(main()).not.toHaveClass("motion-step");
    expect(screen.getByText("Oak Yard")).toHaveClass("motion-new-words");
    expect(screen.getByText("12 people")).not.toHaveClass("motion-new-words");
    expect(screen.getByRole("heading")).not.toHaveClass("motion-new-words");
  });

  it("keeps the place while the page is still filling, until someone scrolls", () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(
      (callback) => frames.push(callback),
    );
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    main().scrollTop = 300;
    view.rerender(<Step path={NAME}>{nameField}</Step>);

    let height = 100;
    let top = 0;
    Object.defineProperty(main(), "scrollTop", {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        top = Math.min(value, height);
      },
    });
    setComingBack(true);
    view.rerender(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(top).toBe(100);

    height = 200;
    frames.pop()?.(0);
    expect(top).toBe(200);

    fireEvent.wheel(window);
    expect(cancel).toHaveBeenCalled();
  });

  it("knows the browser's Back, but not a dialog that closes with it", () => {
    window.history.replaceState(null, "", NAME);
    const view = render(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    main().scrollTop = 300;
    view.rerender(<Step path={NAME}>{nameField}</Step>);

    fireEvent.popState(window);
    view.rerender(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(main().scrollTop).toBe(0);

    main().scrollTop = 300;
    view.rerender(<Step path={NAME}>{nameField}</Step>);
    window.history.replaceState(null, "", REVIEW);
    fireEvent.popState(window);
    view.rerender(<Step path={REVIEW}>{card("Oak Court")}</Step>);
    expect(main().scrollTop).toBe(300);
  });
});

describe("useKeptSeeAll", () => {
  function List() {
    const [expanded, setExpanded] = useKeptSeeAll("membership-methods");
    return (
      <button type="button" onClick={() => setExpanded(true)}>
        {expanded ? "All" : "Few"}
      </button>
    );
  }

  it("opens as it was left after Back, and closed after going on", () => {
    const first = render(<List />);
    fireEvent.click(screen.getByText("Few"));
    first.unmount();

    setComingBack(true);
    const second = render(<List />);
    expect(screen.getByText("All")).toBeInTheDocument();
    second.unmount();

    setComingBack(false);
    render(<List />);
    expect(screen.getByText("Few")).toBeInTheDocument();
  });
});
