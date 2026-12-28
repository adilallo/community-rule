import "@testing-library/jest-dom/vitest";
import { act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ClearPart from "../../app/(marketing)/blog/_components/ClearPart";
import DecisionCard from "../../app/(marketing)/blog/knowledge-management-and-institutional-amnesia/_components/DecisionCard";
import HalfHourClock from "../../app/(marketing)/blog/knowledge-management-and-institutional-amnesia/_components/HalfHourClock";
import WhoKnowsWhat from "../../app/(marketing)/blog/knowledge-management-and-institutional-amnesia/_components/WhoKnowsWhat";
import { renderWithProviders as render, screen } from "../utils/test-utils";

describe("who knows what", () => {
  const hill = (person: number) =>
    screen.getByRole("button", { name: `Take away person ${person}` });

  beforeEach(() => {
    render(
      <WhoKnowsWhat
        title="fig."
        summary="Summary"
        after="After they left"
        hint="Tap"
        known={[
          { thing: "keys", people: [1, 5] },
          { thing: "books", people: [5] },
          { thing: "permits", people: [5] },
          { thing: "van", people: [2] },
        ]}
        alone="known to nobody else"
        gone="and gone"
      />,
    );
  });

  it("starts with the fifth person away and says nothing yet", () => {
    expect(hill(5)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getAllByText("?")).toHaveLength(2);
    expect(
      screen.getAllByAltText("Person 5 knew this and nobody else does"),
    ).toHaveLength(2);
    expect(screen.getByAltText("Person 5 knew this")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("takes one person away at a time and brings them back", async () => {
    await userEvent.click(hill(2));
    expect(hill(2)).toHaveAttribute("aria-pressed", "true");
    expect(hill(5)).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByAltText("Person 5 knows")).toHaveLength(3);
    expect(screen.getAllByText("?")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Person 2 is away. 1");

    await userEvent.click(hill(2));
    expect(hill(2)).toHaveFocus();
    expect(hill(2)).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("?")).toBeNull();
    expect(screen.getByText("After they left")).toHaveClass("invisible");
    expect(screen.getByRole("status")).toHaveTextContent("Everyone is here.");
  });
});

describe("the half hour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<HalfHourClock alt="A clock" start="start" stop="stop" />);
  });
  afterEach(() => vi.useRealTimers());

  const press = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const wait = (minutes: number) =>
    act(() => vi.advanceTimersByTime(minutes * 60_000));
  const marksGone = () =>
    [...document.querySelectorAll("svg g path")].filter(
      (cover) => !cover.classList.contains("opacity-0"),
    ).length;

  it("counts down, takes a mark off each minute and says the time now and then", () => {
    expect(screen.getByRole("timer")).toHaveTextContent("30:00");
    press("start");
    wait(1);
    expect(screen.getByRole("timer")).toHaveTextContent("29:00");
    expect(marksGone()).toBe(1);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    wait(4);
    expect(screen.getByRole("status")).toHaveTextContent("25 minutes left");
    wait(1);
    expect(screen.getByRole("status")).toHaveTextContent("25 minutes left");
    wait(24);
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(marksGone()).toBe(30);
    expect(screen.getByRole("status")).toHaveTextContent("Time is up");
    expect(screen.getByRole("button", { name: "start" })).toBeInTheDocument();
  });

  it("goes back to the whole half hour when stopped", () => {
    press("start");
    wait(7);
    press("stop");
    wait(1);
    expect(screen.getByRole("timer")).toHaveTextContent("30:00");
    expect(marksGone()).toBe(0);
  });
});

describe("the cards", () => {
  beforeEach(() => window.localStorage.clear());

  it("names each blank with its card, keeps it, and clears them all", async () => {
    const labels = {
      date: "Date",
      decided: "Decided",
      why: "Why",
      does: "Does",
      checks: "Checks",
      review: "Review",
    };
    const open = () =>
      render(
        <>
          <ul id="cards">
            {[1, 2].map((card) => (
              <DecisionCard
                key={card}
                part="test"
                card={card}
                labels={labels}
              />
            ))}
          </ul>
          <ClearPart part="test" target="cards">
            Clear
          </ClearPart>
        </>,
      );
    const { unmount } = open();
    await userEvent.type(screen.getByLabelText("Why, card 2"), "Rent");
    unmount();

    open();
    expect(screen.getByLabelText("Why, card 2")).toHaveValue("Rent");
    expect(screen.getByLabelText("Why, card 1")).toHaveValue("");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByLabelText("Why, card 2")).toHaveValue("");
    expect(screen.getByLabelText("Date, card 1")).toHaveFocus();
  });
});
