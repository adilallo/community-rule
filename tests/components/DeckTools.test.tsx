import { act, fireEvent, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DeckTools from "../../app/components/controls/DeckTools";
import recommendations from "../../messages/en/create/customRule/recommendations.json";
import { renderWithProviders as render } from "../utils/test-utils";

function Tools({
  count = 12,
  onWriteOne,
}: {
  count?: number;
  onWriteOne?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <DeckTools
      name="All conflict agreements"
      copy={recommendations.search}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => {
        setOpen(false);
        setQuery("");
      }}
      query={query}
      onQueryChange={setQuery}
      count={count}
      onWriteOne={onWriteOne}
    />
  );
}

const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (value: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });

describe("DeckTools", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("takes no focus until it is pressed", () => {
    render(<Tools />);
    expect(document.body).toHaveFocus();
  });

  it("opens a named field with the cursor in it and gives focus back", () => {
    render(<Tools />);
    press("Search");
    expect(
      screen.getByRole("searchbox", { name: "Search these agreements" }),
    ).toHaveFocus();

    press("Close search");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  });

  it("shows what the field searches while it is empty", () => {
    render(<Tools />);
    press("Search");
    expect(screen.getByRole("searchbox")).toHaveAttribute(
      "placeholder",
      "Search these agreements",
    );
  });

  it.each([
    [12, "12 agreements"],
    [1, "1 agreement"],
  ])("shows a count of %i once something is typed", (count, words) => {
    render(<Tools count={count} />);
    press("Search");
    expect(screen.queryByText(words)).toBeNull();

    type("chat");
    expect(screen.getByText(words)).toBeInTheDocument();
  });

  it("leaves the field without a count when nothing matches, and says so", () => {
    vi.useFakeTimers();
    render(<Tools count={0} />);
    press("Search");
    type(" closing $& ");
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByRole("searchbox").parentElement).toHaveTextContent(/^$/);

    act(() => vi.advanceTimersByTime(700));
    expect(status).toHaveTextContent("No agreement matches “closing $&”");
  });

  it("says the count only when typing pauses", () => {
    vi.useFakeTimers();
    render(<Tools />);
    press("Search");
    type("ch");
    act(() => vi.advanceTimersByTime(400));
    type("chat");
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByRole("status")).toHaveTextContent("12 agreements");
  });

  it("keeps the list's name while the field is open", () => {
    render(<Tools />);
    press("Search");
    expect(
      screen.getByRole("heading", { name: /All conflict agreements/ }),
    ).toBeInTheDocument();
  });

  it("has Write one after Search, except while a search is open", () => {
    const onWriteOne = vi.fn();
    render(<Tools onWriteOne={onWriteOne} />);
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Search", "Write one"]);
    press("Write one");
    expect(onWriteOne).toHaveBeenCalledOnce();

    press("Search");
    expect(screen.queryByRole("button", { name: "Write one" })).toBeNull();
  });

  it("has no accessibility violations, closed or open", async () => {
    const { container } = render(<Tools onWriteOne={() => {}} />);
    expect((await axe(container)).violations).toEqual([]);
    press("Search");
    expect((await axe(container)).violations).toEqual([]);
  });
});
