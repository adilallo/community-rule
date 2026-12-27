import "@testing-library/jest-dom/vitest";
import { act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ClearPart from "../../app/(marketing)/blog/_components/ClearPart";
import {
  TypedBlank,
  TypedBox,
  TypedDate,
} from "../../app/(marketing)/blog/_components/TypedField";
import DecisionLog from "../../app/(marketing)/blog/making-decisions-without-hierarchy/_components/DecisionLog";
import PlayedDrawing from "../../app/(marketing)/blog/making-decisions-without-hierarchy/_components/PlayedDrawing";
import SortADecision from "../../app/(marketing)/blog/making-decisions-without-hierarchy/_components/SortADecision";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => window.localStorage.clear());

describe("the two questions about a decision", () => {
  const openGrid = () =>
    render(
      <SortADecision
        ways={["Alone", "Tell", "Ask", "Together"].map((name) => ({
          name,
          file: name.toLowerCase(),
          text: "",
          lines: [`${name} here`],
        }))}
        answers={{ undo: ["EASY", "HARD"], who: ["MINE", "OURS"] }}
        alt="A grid"
        clear="Clear"
      />,
    );
  const isLit = (name: string) =>
    !screen
      .getByText(`${name}.`)
      .closest("li")
      ?.className.includes("opacity-[");
  const lit = () => ["Alone", "Tell", "Ask", "Together"].filter(isLit);

  it("lights up the ways that fit, says them, and keeps the answers", async () => {
    const { unmount } = openGrid();
    expect(lit()).toHaveLength(4);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole("radio", { name: "HARD" }));
    expect(lit()).toEqual(["Ask", "Together"]);
    expect(screen.getByRole("status")).toHaveTextContent("Ask, Together");
    await userEvent.click(screen.getByRole("radio", { name: "OURS" }));
    expect(lit()).toEqual(["Together"]);
    unmount();

    openGrid();
    expect(lit()).toEqual(["Together"]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("empties both questions with Clear", async () => {
    openGrid();
    await userEvent.click(screen.getByRole("radio", { name: "EASY" }));
    await userEvent.click(screen.getByRole("radio", { name: "MINE" }));
    await press("Clear");
    screen
      .getAllByRole("radio")
      .forEach((radio) => expect(radio).not.toBeChecked());
    expect(lit()).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "EASY" })).toHaveFocus();
  });
});

describe("the playing drawings", () => {
  const tones = vi.fn();
  const opened = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    const knob = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    });
    const node = () => {
      const made = {
        gain: knob(),
        frequency: knob(),
        type: "",
        connect: (next: unknown) => next,
        start: tones,
        stop: vi.fn(),
      };
      return made;
    };
    vi.stubGlobal(
      "AudioContext",
      class {
        currentTime = 0;
        destination = {};
        constructor() {
          opened();
        }
        resume = () => Promise.resolve();
        createGain = node;
        createOscillator = node;
        createBiquadFilter = node;
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const button = (name: string) => screen.getByRole("button", { name });

  it("is silent until Play, plays one at a time, and stops with a second press", () => {
    render(
      <>
        <PlayedDrawing name="voting" alt="Votes" play="Play" title="Voting" />
        <PlayedDrawing name="consent" alt="Yes" play="Play" title="Consent" />
      </>,
    );
    act(() => vi.advanceTimersByTime(5000));
    expect(opened).not.toHaveBeenCalled();

    fireEvent.click(button("Play Voting"));
    act(() => vi.advanceTimersByTime(1000));
    expect(tones).toHaveBeenCalled();
    expect(button("Play Voting")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button("Play Consent"));
    expect(button("Play Voting")).toHaveAttribute("aria-pressed", "false");
    expect(button("Play Consent")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button("Play Consent"));
    expect(button("Play Consent")).toHaveAttribute("aria-pressed", "false");
    tones.mockClear();
    act(() => vi.advanceTimersByTime(60_000));
    expect(tones).not.toHaveBeenCalled();
  });

  it("stops by itself at the end", () => {
    render(
      <PlayedDrawing name="voting" alt="Votes" play="Play" title="Voting" />,
    );
    fireEvent.click(button("Play Voting"));
    act(() => vi.advanceTimersByTime(120_000));
    expect(button("Play Voting")).toHaveAttribute("aria-pressed", "false");
  });
});

describe("the forms", () => {
  it("adds a line to the log, moves to it, and keeps what is in it", async () => {
    // jsdom lays nothing out, so every row counts as hidden without this.
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    const openLog = () =>
      render(<DecisionLog columns={["DATE", "WHAT"]} add="Add a line" />);
    const first = openLog();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    await press("Add a line");
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    const fifth = screen.getByRole("textbox", { name: "DATE, line 5" });
    expect(fifth).toHaveFocus();
    await userEvent.type(fifth, "3 May");
    first.unmount();

    openLog();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByRole("textbox", { name: "DATE, line 5" })).toHaveValue(
      "3 May",
    );
    vi.restoreAllMocks();
  });

  it("clears its own part and leaves the others", async () => {
    render(
      <>
        <TypedBlank part="zine-a" name="hours" label="Hours" className="" />
        <TypedDate part="zine-a" name="agreed" label="Agreed" className="" />
        <div id="questions">
          <TypedBox part="zine-b" name="1" label="Who" />
        </div>
        <ClearPart part="zine-b" target="questions">
          Clear
        </ClearPart>
      </>,
    );
    const field = (name: string) => screen.getByRole("textbox", { name });
    await userEvent.type(field("Hours"), "24");
    await userEvent.type(field("Agreed, month"), "5");
    await userEvent.type(field("Who"), "Everyone");
    await press("Clear");
    expect(field("Who")).toHaveValue("");
    expect(field("Who")).toHaveFocus();
    expect(field("Hours")).toHaveValue("24");
    expect(field("Agreed, month")).toHaveValue("5");
  });
});
