import {
  renderWithProviders as render,
  screen,
  cleanup,
  fireEvent,
  act,
} from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import { vi, describe, test, expect, afterEach } from "vitest";
import CardStack from "../../app/components/cards/CardStack";

const SAMPLE_CARDS = [
  {
    id: "1",
    label: "Option A",
    supportText: "Description A",
    recommended: true,
  },
  {
    id: "2",
    label: "Option B",
    supportText: "Description B",
    recommended: false,
  },
  {
    id: "3",
    label: "Option C",
    supportText: "Description C",
    recommended: true,
  },
];

const OWN_CARD = {
  label: "Write your own agreement",
  hint: "Start with a name.",
};

const SEARCH = {
  deckName: "All communication agreements",
  searchCopy: {
    open: "Search",
    label: "Search these agreements",
    close: "Close search",
    found: "{count} agreements",
    foundOne: "1 agreement",
    none: "No agreement matches “{name}”",
    noneHint: "Write your own and start with that name.",
  },
};

const openSearch = () =>
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
const field = () =>
  screen.getByRole("searchbox", { name: "Search these agreements" });
const type = (value) => fireEvent.change(field(), { target: { value } });
const cardNames = () =>
  screen
    .getAllByRole("button", { name: /^Option/ })
    .map((card) => card.getAttribute("aria-label").split(":")[0]);

afterEach(() => {
  cleanup();
});

describe("CardStack Component", () => {
  test("renders up to 5 recommended cards in compact (grid) mode", () => {
    render(<CardStack cards={SAMPLE_CARDS} expanded={false} />);

    expect(screen.getAllByText("Option A").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Option C").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Option B")).not.toBeInTheDocument();
  });

  test("renders all cards in expanded (list) mode", () => {
    render(<CardStack cards={SAMPLE_CARDS} expanded={true} />);

    expect(screen.getAllByText("Option A").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Option B").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Option C").length).toBeGreaterThanOrEqual(1);
  });

  test("hides helper icons on compact, expanded, and single-stack cards", () => {
    const { unmount } = render(
      <CardStack cards={SAMPLE_CARDS} expanded={false} />,
    );
    expect(screen.queryByText("?")).not.toBeInTheDocument();
    unmount();

    const expanded = render(<CardStack cards={SAMPLE_CARDS} expanded={true} />);
    expect(screen.queryByText("?")).not.toBeInTheDocument();
    expanded.unmount();

    render(<CardStack cards={SAMPLE_CARDS} layout="singleStack" />);
    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  test("See all shows every card two across from 640, with rows of equal height", () => {
    render(<CardStack cards={SAMPLE_CARDS} expanded={true} />);

    const press = screen.getByRole("button", {
      name: "Option A: Description A",
    });
    expect(press.parentElement.parentElement).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "auto-rows-fr",
    );
  });

  test("the deck centers a short last row and keeps every row one height", () => {
    const cards = ["A", "B", "C", "D", "E"].map((name) => ({
      id: name,
      label: `Card ${name}`,
      supportText: name,
      recommended: true,
    }));
    const { rerender } = render(<CardStack cards={cards} />);

    const cell = (name) =>
      screen.getByRole("button", { name: `Card ${name}: ${name}` })
        .parentElement;
    for (const { id } of cards) expect(cell(id)).toHaveClass("md:col-span-2");
    expect(cell("A").parentElement).toHaveClass("auto-rows-fr");
    expect(cell("D")).toHaveClass("lg:col-start-2");
    expect(cell("E")).toHaveClass("md:max-lg:col-start-2");
    expect(cell("C").className).not.toMatch(/col-start/);

    rerender(<CardStack cards={cards.slice(0, 4)} />);
    expect(cell("D")).toHaveClass("lg:col-start-3");
  });

  test("the tile for an own card counts in the last row", () => {
    render(
      <CardStack
        cards={SAMPLE_CARDS.map((card) => ({ ...card, recommended: true }))}
        ownCard={OWN_CARD}
        onWriteOwnCard={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    ).toHaveClass("lg:col-start-3");
  });

  test.each([
    ["the compact deck", { expanded: false }],
    ["See all", { expanded: true }],
    ["the rows on Decisions", { layout: "singleStack" }],
  ])("%s ends with a tile for an own card", (_name, props) => {
    const onWriteOwnCard = vi.fn();
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        ownCard={OWN_CARD}
        onWriteOwnCard={onWriteOwnCard}
        hasMore={false}
        {...props}
      />,
    );

    const last = screen.getAllByRole("button").at(-1);
    expect(last).toHaveTextContent("Write your own agreement");
    fireEvent.click(last);
    expect(onWriteOwnCard).toHaveBeenCalledWith("");
  });

  test("a search with no match shows a message and a button, and no card", () => {
    const onWriteOwnCard = vi.fn();
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        expanded={true}
        {...SEARCH}
        ownCard={OWN_CARD}
        onWriteOwnCard={onWriteOwnCard}
      />,
    );

    openSearch();
    type(" Potluck $& ");

    expect(
      screen.getByRole("heading", {
        name: "No agreement matches “Potluck $&”",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Write your own and start with that name."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["", "Write your own agreement"]);
    fireEvent.click(
      screen.getByRole("button", { name: "Write your own agreement" }),
    );
    expect(onWriteOwnCard).toHaveBeenCalledWith("Potluck $&");

    type("Option B");
    expect(screen.getByText("1 agreement")).toBeInTheDocument();
    expect(screen.queryByText(/No agreement matches/)).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );
    expect(onWriteOwnCard).toHaveBeenLastCalledWith("");
  });

  test("the search is a button beside the deck's name until it is pressed", () => {
    const { rerender } = render(<CardStack cards={SAMPLE_CARDS} {...SEARCH} />);
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();

    rerender(<CardStack cards={SAMPLE_CARDS} expanded={true} {...SEARCH} />);
    expect(
      screen.getByRole("heading", { name: "All communication agreements" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();

    openSearch();
    expect(field()).toHaveFocus();
    expect(cardNames()).toEqual(["Option A", "Option B", "Option C"]);
  });

  test("picking a card keeps the search and what it found", () => {
    render(<CardStack cards={SAMPLE_CARDS} expanded={true} {...SEARCH} />);
    openSearch();
    type("option b");
    fireEvent.click(screen.getByRole("button", { name: /^Option B/ }));

    expect(field()).toHaveValue("option b");
    expect(screen.getByText("SELECTED")).toBeInTheDocument();
    expect(cardNames()).toEqual(["Option B"]);
  });

  test.each([
    [
      "Close search",
      () =>
        fireEvent.click(screen.getByRole("button", { name: "Close search" })),
    ],
    ["Escape", () => fireEvent.keyDown(field(), { key: "Escape" })],
  ])("%s brings back every card and the button", (_name, close) => {
    render(<CardStack cards={SAMPLE_CARDS} expanded={true} {...SEARCH} />);
    openSearch();
    type("Option B");
    close();

    expect(cardNames()).toEqual(["Option A", "Option B", "Option C"]);
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
    openSearch();
    expect(field()).toHaveValue("");
  });

  test("gray shapes stand in for the cards while they load", () => {
    const { container } = render(
      <CardStack
        cards={SAMPLE_CARDS}
        hasMore={true}
        loadingLabel="Loading agreements"
        ownCard={OWN_CARD}
        onWriteOwnCard={vi.fn()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading agreements");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    const buttons = [...container.querySelectorAll("button, [tabindex]")];
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button.closest("[inert]")).not.toBeNull();
      expect(button.closest(".invisible")).not.toBeNull();
    }
  });

  test("See all moves focus to the search and goes away", async () => {
    const user = userEvent.setup();
    render(<CardStack cards={SAMPLE_CARDS} hasMore={true} {...SEARCH} />);
    expect(document.body).toHaveFocus();

    await user.click(screen.getByRole("button", { name: /^See all/ }));
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();

    expect(
      screen.queryByRole("button", { name: /^See all/ }),
    ).not.toBeInTheDocument();
  });

  test("shows See all toggle when hasMore is true", () => {
    render(<CardStack cards={SAMPLE_CARDS} hasMore={true} />);

    expect(
      screen.getByRole("button", { name: "See all communication approaches" }),
    ).toBeInTheDocument();
  });

  test("does not show toggle when hasMore is false", () => {
    render(<CardStack cards={SAMPLE_CARDS} hasMore={false} />);

    expect(
      screen.queryByRole("button", {
        name: "See all communication approaches",
      }),
    ).not.toBeInTheDocument();
  });

  test("See all adds the other cards and leaves no button under them", async () => {
    const user = userEvent.setup();
    render(<CardStack cards={SAMPLE_CARDS} hasMore={true} {...SEARCH} />);
    expect(cardNames()).toEqual(["Option A", "Option C"]);

    await user.click(screen.getByRole("button", { name: /^See all/ }));
    expect(cardNames()).toEqual(["Option A", "Option B", "Option C"]);

    openSearch();
    type("nothing like this");
    expect(
      screen.getAllByRole("button").map((button) => button.textContent.trim()),
    ).toEqual([""]);
  });

  test("single-stack See all is centered, not end-aligned", () => {
    render(
      <CardStack cards={SAMPLE_CARDS} hasMore={true} layout="singleStack" />,
    );

    const toggle = screen.getByRole("button", {
      name: "See all communication approaches",
    });
    expect(toggle.parentElement.className).toMatch(/\bself-center\b/);
    expect(toggle.parentElement.className).not.toMatch(/\bself-end\b/);
  });

  test("calls onCardSelect when a card is clicked", () => {
    const onCardSelect = vi.fn();
    render(<CardStack cards={SAMPLE_CARDS} onCardSelect={onCardSelect} />);

    const cardButtons = screen.getAllByRole("button", {
      name: "Option A: Description A",
    });
    fireEvent.click(cardButtons[0]);
    expect(onCardSelect).toHaveBeenCalledWith("1");
  });

  test("renders with selectedId", () => {
    render(<CardStack cards={SAMPLE_CARDS} selectedId="1" />);

    expect(screen.getAllByText("SELECTED").length).toBeGreaterThanOrEqual(1);
  });

  test("the compact deck shows seven recommended cards with their tag", () => {
    const cards = Array.from({ length: 8 }, (_, index) => ({
      id: String(index),
      label: `Card ${index}`,
      supportText: `Desc ${index}`,
      recommended: true,
    }));
    render(<CardStack cards={cards} layout="singleStack" expanded={false} />);

    expect(
      screen.getAllByRole("button", { name: /Card \d: Desc \d/ }),
    ).toHaveLength(7);
    expect(screen.getAllByText("RECOMMENDED")).toHaveLength(7);
  });

  test("a deck put in a new place by See all takes the focus there", () => {
    const { unmount } = render(
      <CardStack cards={SAMPLE_CARDS} expanded={true} {...SEARCH} />,
    );
    expect(document.body).toHaveFocus();
    unmount();

    render(
      <CardStack
        cards={SAMPLE_CARDS}
        expanded={true}
        focusSearchOnMount
        {...SEARCH}
      />,
    );
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  });

  test("rows become two columns with a search on See all", () => {
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        layout="singleStack"
        expanded={true}
        {...SEARCH}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Option A: Description A" })
        .parentElement.parentElement,
    ).toHaveClass("md:grid-cols-2");

    openSearch();
    type("Option B");
    expect(
      screen.getByRole("button", { name: "Option B: Description B" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Option A: Description A" }),
    ).not.toBeInTheDocument();
  });

  test("a width change during a search scrolls nothing", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const media = new EventTarget();
    const { matchMedia } = window;
    window.matchMedia = () => Object.assign(media, { matches: false });
    const setWide = (matches) =>
      act(() => {
        media.dispatchEvent(Object.assign(new Event("change"), { matches }));
      });
    try {
      render(<CardStack cards={SAMPLE_CARDS} expanded={true} {...SEARCH} />);

      openSearch();
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      setWide(true);
      setWide(false);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole("button", { name: "Close search" }));
      setWide(true);
      openSearch();
      setWide(false);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    } finally {
      window.matchMedia = matchMedia;
      delete Element.prototype.scrollIntoView;
    }
  });

  test("calls onCardSelect when re-clicking an already selected card", () => {
    const onCardSelect = vi.fn();
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        selectedIds={["1"]}
        onCardSelect={onCardSelect}
      />,
    );

    const cardButtons = screen.getAllByRole("button", {
      name: "Option A: Description A",
    });
    fireEvent.click(cardButtons[0]);
    expect(onCardSelect).toHaveBeenCalledWith("1");
    expect(
      screen.queryByRole("button", { name: "Remove policy" }),
    ).not.toBeInTheDocument();
  });
});
