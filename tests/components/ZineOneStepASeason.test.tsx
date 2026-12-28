import "@testing-library/jest-dom/vitest";
import { act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LooseCards from "../../app/(marketing)/blog/not-all-at-once/_components/LooseCards";
import SixSteps from "../../app/(marketing)/blog/not-all-at-once/_components/SixSteps";
import { stair } from "../../app/(marketing)/blog/not-all-at-once/_components/stair";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const button = (name: string) => screen.getByRole("button", { name });

describe("the stair", () => {
  beforeEach(() => {
    stair.clear();
    render(
      <SixSteps
        id="stair"
        alt="Six steps"
        steps={["one", "two", "three", "four", "five", "six"]}
        labels={{
          own: "Our step",
          add: "Add",
          wait: "Wait",
          back: "Take back",
          season: "Season",
          check: "Check",
          full: "Too much",
          print: "Print",
          clear: "Clear",
        }}
      >
        fig.
      </SixSteps>,
    );
  });
  afterEach(() => vi.useRealTimers());

  const current = () => document.querySelector('[aria-current="step"]');

  it("refuses a second step in the same season", () => {
    vi.useFakeTimers();
    fireEvent.click(button("three"));
    expect(screen.getByRole("status")).toHaveTextContent("Too much");
    expect(button("three")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("takes a step after a wait, says so, and moves on to the wait", async () => {
    await userEvent.click(button("Wait"));
    expect(current()).toHaveTextContent("two");
    await userEvent.click(button("three"));
    expect(current()).toHaveTextContent("three");
    expect(screen.queryByRole("button", { name: "three" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("three");
    expect(button("Wait")).toHaveFocus();

    await userEvent.click(button("Take back"));
    expect(button("three")).toBeInTheDocument();
  });

  it("puts a step of one's own on the stair, but not twice", async () => {
    const own = screen.getByLabelText("Our step");
    await userEvent.click(button("Wait"));
    await userEvent.type(own, "  Buy a kettle {Enter}");
    expect(current()).toHaveTextContent("Buy a kettle");
    expect(own).toHaveValue("");

    await userEvent.click(button("Wait"));
    await userEvent.type(own, "Buy a kettle{Enter}");
    expect(own).toHaveValue("Buy a kettle");
    expect(screen.getAllByText("Buy a kettle")).toHaveLength(1);
  });

  it("clears the steps and the checks", async () => {
    const check = screen.getAllByLabelText("Check")[0];
    await userEvent.type(check, "1 June");
    await userEvent.click(button("Wait"));
    await userEvent.click(button("Clear"));
    expect(check).toHaveValue("");
    expect(current()).toHaveTextContent("one");
  });
});

describe("the loose cards", () => {
  beforeEach(() => {
    // jsdom knows no pointer events.
    vi.stubGlobal("PointerEvent", MouseEvent);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    render(
      <LooseCards
        label="Loose"
        cards={[
          { art: "a", size: [1, 1], left: 0, top: 0, tilt: 4, words: "Dues" },
          { art: "b", size: [1, 1], left: 50, top: 0, tilt: -4, words: "Bank" },
        ]}
      />,
    );
    // jsdom has no layout: a table of 400 by 300 with cards of 100 by 50.
    const table = screen.getByRole("group", { name: "Loose" });
    Object.defineProperties(table, {
      clientWidth: { value: 400 },
      clientHeight: { value: 300 },
    });
    Object.defineProperties(button("Dues"), {
      offsetWidth: { value: 100 },
      offsetHeight: { value: 50 },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  const lies = () => button("Dues").style.transform;
  const drag = (x: number, y: number) => {
    const card = button("Dues");
    fireEvent.pointerDown(card, { button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(card, { clientX: x, clientY: y });
    fireEvent.pointerUp(card);
    fireEvent.click(card, { detail: 1 });
  };

  it("turns a card on a press, also with a finger that shakes", () => {
    drag(2, 2);
    expect(lies()).toBe("translate(0%, 0px) rotate(-5.5deg)");
    fireEvent.click(button("Dues"), { detail: 0 });
    expect(lies()).toBe("translate(0%, 0px) rotate(7deg)");
  });

  it("moves a card, keeps it on the table and puts it on top", () => {
    drag(50, 20);
    expect(lies()).toBe("translate(50%, 20px) rotate(4deg)");
    drag(9000, 9000);
    expect(lies()).toBe("translate(300%, 260px) rotate(4deg)");
    expect(Number(button("Dues").style.zIndex)).toBeGreaterThan(
      Number(button("Bank").style.zIndex),
    );
  });

  it("moves a card with the arrow keys", () => {
    fireEvent.keyDown(button("Dues"), { key: "ArrowRight" });
    fireEvent.keyDown(button("Dues"), { key: "ArrowDown" });
    fireEvent.keyDown(button("Dues"), { key: "ArrowUp" });
    fireEvent.keyDown(button("Dues"), { key: "ArrowUp" });
    expect(lies()).toBe("translate(16%, 0px) rotate(4deg)");
  });
});
