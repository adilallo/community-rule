import {
  renderWithProviders as render,
  screen,
  cleanup,
  fireEvent,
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
  label: "Write your own card",
  hint: "Start with a name.",
  noMatch: "No card matches “{name}.”",
  noMatchLabel: "Write “{name}” as your own card",
  noMatchHint: "We keep the name you typed.",
};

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
      screen.getByRole("button", { name: /^Write your own card/ }),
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
    expect(last).toHaveTextContent("Write your own card");
    fireEvent.click(last);
    expect(onWriteOwnCard).toHaveBeenCalledWith("");
  });

  test("a search with no match offers a card with the typed name", () => {
    const onWriteOwnCard = vi.fn();
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        expanded={true}
        searchPlaceholder="Search this deck"
        ownCard={OWN_CARD}
        onWriteOwnCard={onWriteOwnCard}
      />,
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: " Potluck $& " },
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "No card matches “Potluck $&.”",
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Write “Potluck \$&” as your own/ }),
    );
    expect(onWriteOwnCard).toHaveBeenCalledWith("Potluck $&");

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Option B" },
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.click(
      screen.getByRole("button", { name: /^Write your own card/ }),
    );
    expect(onWriteOwnCard).toHaveBeenLastCalledWith("");
  });

  test("a loading line stands in for the cards", () => {
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        hasMore={true}
        loadingLabel="Loading cards"
        ownCard={OWN_CARD}
        onWriteOwnCard={vi.fn()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading cards");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("See all moves focus to the search and Show less keeps it on the button", async () => {
    const user = userEvent.setup();
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        hasMore={true}
        searchPlaceholder="Search this deck"
      />,
    );
    expect(document.body).toHaveFocus();

    await user.click(screen.getByRole("button", { name: /^See all/ }));
    expect(screen.getByRole("searchbox")).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.getByRole("button", { name: /^See all/ })).toHaveFocus();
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

  test("toggle expands when clicked", async () => {
    const user = userEvent.setup();
    render(<CardStack cards={SAMPLE_CARDS} hasMore={true} />);

    const toggle = screen.getByRole("button", {
      name: "See all communication approaches",
    });
    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: "Show less" }),
    ).toBeInTheDocument();
  });

  test("single-stack See all / Show less is centered, not end-aligned", () => {
    render(
      <CardStack cards={SAMPLE_CARDS} hasMore={true} layout="singleStack" />,
    );

    const toggle = screen.getByRole("button", {
      name: "See all communication approaches",
    });
    expect(toggle.className).toMatch(/\bself-center\b/);
    expect(toggle.className).not.toMatch(/\bself-end\b/);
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

  test("See all search filters the expanded single-stack", () => {
    render(
      <CardStack
        cards={SAMPLE_CARDS}
        layout="singleStack"
        expanded={true}
        searchPlaceholder="Search this deck"
      />,
    );

    const search = screen.getByRole("searchbox", { name: "Search this deck" });
    fireEvent.change(search, { target: { value: "Option B" } });
    expect(
      screen.getByRole("button", { name: "Option B: Description B" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Option A: Description A" }),
    ).not.toBeInTheDocument();
  });

  test("the alternative stays inside its card when the card is picked", () => {
    render(
      <CardStack
        cards={[
          {
            id: "1",
            label: "Option A",
            supportText: "Catalog copy",
            recommended: true,
            alternative: {
              id: "2",
              label: "Option B",
              reason: "Suggested because you are local",
            },
          },
        ]}
        selectedIds={["1"]}
        alternativePrefix="Another way to do this"
        onAlternativeSelect={vi.fn()}
      />,
    );

    const card = screen.getByRole("button", {
      name: "Option A: Catalog copy",
    }).parentElement;
    const link = screen.getByRole("button", { name: "Option B" });
    expect(card).toContainElement(link);
    expect(card).toHaveTextContent(
      "Another way to do thisOption BSuggested because you are local",
    );
  });

  test("compact alternative row opens the named card", () => {
    const onAlternativeSelect = vi.fn();
    const onCardSelect = vi.fn();
    render(
      <CardStack
        cards={[
          {
            id: "1",
            label: "Option A",
            supportText: "Description A",
            recommended: true,
            alternative: { id: "2", label: "Option B" },
          },
        ]}
        layout="singleStack"
        alternativePrefix="Another way to do this"
        onAlternativeSelect={onAlternativeSelect}
        onCardSelect={onCardSelect}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Option B" }));
    expect(onAlternativeSelect).toHaveBeenCalledWith("2");
    expect(onCardSelect).not.toHaveBeenCalled();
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
