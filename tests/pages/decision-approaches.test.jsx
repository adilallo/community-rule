import {
  renderWithProviders as render,
  screen,
  cleanup,
  within,
  waitFor,
} from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import { describe, test, expect, afterEach } from "vitest";
import { useLayoutEffect } from "react";
import { DecisionApproachesScreen } from "../../app/(app)/create/screens/right-rail/DecisionApproachesScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";

const CUSTOM_APPROACH_ID = "550e8400-e29b-41d4-a716-446655440000";

function DecisionApproachesScreenWithState({ initial }) {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(initial);
  }, [replaceState, initial]);
  return <DecisionApproachesScreen />;
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("Create flow decision-approaches page", () => {
  test("renders without error", () => {
    render(<DecisionApproachesScreen />);

    expect(
      screen.getByRole("heading", {
        name: "How does your community decide, for small things and for big ones?",
      }),
    ).toBeInTheDocument();
  });

  test("renders sidebar description with add link", () => {
    render(<DecisionApproachesScreen />);

    const addControl = screen.getByRole("button", {
      name: /^add your own$/i,
    });
    expect(addControl).toBeInTheDocument();

    const description = addControl.parentElement;
    expect(description).not.toBeNull();
    expect(description?.textContent).toMatch(
      /Pick agreements for everyday decisions/,
    );
    expect(description?.textContent).toMatch(/your own/);
  });

  test("with a finalized custom approach, sidebar still shows add (not Remove policy)", () => {
    render(
      <DecisionApproachesScreenWithState
        initial={{
          selectedDecisionApproachIds: [CUSTOM_APPROACH_ID],
          customMethodCardMetaById: {
            [CUSTOM_APPROACH_ID]: {
              label: "My approach",
              supportText: "Desc",
            },
          },
        }}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Remove policy" }),
    ).not.toBeInTheDocument();
    const addControl = screen.getByRole("button", { name: /^add your own$/i });
    expect(addControl).toBeInTheDocument();
    const description = addControl.parentElement;
    expect(description?.textContent).toMatch(
      /Pick agreements for everyday decisions/,
    );
    expect(description?.textContent).toMatch(/your own/);
  });

  test("renders card stack with See all decision agreements toggle", () => {
    render(<DecisionApproachesScreen />);

    expect(
      screen.getByRole("button", { name: "See all decision agreements" }),
    ).toBeInTheDocument();
  });

  test("renders recommended approach cards", () => {
    render(<DecisionApproachesScreen />);

    expect(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Do-ocracy: Whoever does the work/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /When to ask the group: Any member can act alone/,
      }),
    ).toBeInTheDocument();
  });

  test("toggle expands and shows Show less", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const toggle = screen.getByRole("button", {
      name: "See all decision agreements",
    });
    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: "Show less" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /^add your own$/i }),
    ).toHaveLength(1);
  });

  test("a search with no match starts an own card with the typed name", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", { name: "See all decision agreements" }),
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(screen.getByRole("searchbox"), "Coin toss");
    await user.click(
      screen.getByRole("button", {
        name: /^Write “Coin toss” as your own agreement/,
      }),
    );

    expect(
      within(await screen.findByRole("dialog")).getByDisplayValue("Coin toss"),
    ).toBeInTheDocument();
  });

  test("expanded view reveals additional non-recommended approaches", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    expect(
      screen.queryByRole("button", { name: /^Consent \(sociocracy\):/ }),
    ).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", {
      name: "See all decision agreements",
    });
    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: /^Consent \(sociocracy\):/ }),
    ).toBeInTheDocument();
  });

  test("selecting an approach in the expanded list does not move it to the top", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", { name: "See all decision agreements" }),
    );

    const cardLabels = () =>
      screen
        .getAllByRole("button")
        .map((el) => el.getAttribute("aria-label") || "")
        .filter((label) => label.includes(": "));

    const labelsBefore = cardLabels();
    expect(labelsBefore[0]).toMatch(/^When to ask the group:/);
    expect(
      labelsBefore.some((label) => label.startsWith("Consent (sociocracy):")),
    ).toBe(true);

    await user.click(
      screen.getByRole("button", { name: /^Consent \(sociocracy\):/ }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Add to Rule",
      }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("button", { name: "Show less" }),
    ).toBeInTheDocument();
    expect(cardLabels()).toEqual(labelsBefore);
    expect(
      screen.getByRole("button", { name: /^Consent \(sociocracy\):/ }),
    ).toHaveTextContent("SELECTED");
  });

  test("opens approach fields editable", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Core principle" }),
    );
    const textboxes = within(dialog).getAllByRole("textbox");
    expect(textboxes.length).toBeGreaterThan(0);
    for (const field of textboxes) {
      expect(field).not.toBeDisabled();
    }
  });

  test("clicking a card opens the create modal and confirming selects it", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const card = screen.getByRole("button", {
      name: /Lazy consensus: A proposal passes/,
    });
    await user.click(card);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();

    const confirmButton = within(dialog).getByRole("button", {
      name: "Add to Rule",
    });
    await user.click(confirmButton);

    expect(screen.getByText("SELECTED")).toBeInTheDocument();
  });

  test("re-opening a selected approach shows Cancel and Deselect, and no menu", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const card = screen.getByRole("button", {
      name: /Lazy consensus: A proposal passes/,
    });
    await user.click(card);
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", {
        name: "Add to Rule",
      }),
    );

    await user.click(card);
    const dialogAgain = screen.getByRole("dialog");
    expect(
      within(dialogAgain).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
    expect(
      within(dialogAgain).queryByRole("button", { name: "Add to Rule" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialogAgain).getByRole("button", { name: "Cancel" }),
    ).toBeInTheDocument();
    expect(
      within(dialogAgain).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();

    expect(
      within(dialogAgain).queryByRole("button", { name: "More options" }),
    ).not.toBeInTheDocument();
  });

  test("Deselect from the footer deselects the approach", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const card = screen.getByRole("button", {
      name: /Lazy consensus: A proposal passes/,
    });
    await user.click(card);
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Add to Rule",
      }),
    );

    expect(card).toHaveTextContent("SELECTED");

    await user.click(card);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Deselect",
      }),
    );

    expect(card).not.toHaveTextContent("SELECTED");
  });

  test("Save on a selected approach persists the edit and closes", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const card = screen.getByRole("button", {
      name: /Lazy consensus: A proposal passes/,
    });
    await user.click(card);
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );

    await user.click(card);
    const dialogAgain = await screen.findByRole("dialog");
    await user.click(
      within(dialogAgain).getByRole("button", { name: "Core principle" }),
    );
    const principleField = within(dialogAgain).getByRole("textbox", {
      name: "Why do you decide this way?",
    });
    await user.clear(principleField);
    await user.type(principleField, "Edited principle");
    await user.click(within(dialogAgain).getByRole("button", { name: "Done" }));
    await user.click(within(dialogAgain).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(card);
    expect(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Core principle",
      }),
    ).toHaveAccessibleDescription("Finished. Edited principle");
  });

  test("when editing a published Rule, a card has no menu", async () => {
    const user = userEvent.setup();
    render(
      <DecisionApproachesScreenWithState
        initial={{
          editingPublishedRuleId: "published-rule-1",
          selectedDecisionApproachIds: ["lazy-consensus"],
        }}
      />,
    );

    const card = screen.getByRole("button", {
      name: /Lazy consensus: A proposal passes/,
    });
    await user.click(card);
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: "More options" }),
    ).not.toBeInTheDocument();
  });

  const openScope = async (user, card) => {
    await user.click(screen.getByRole("button", { name: card }));
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Applicable scope" }),
    );
    return {
      dialog,
      chip: (name) => within(dialog).getByRole("button", { name }),
      press: (name) => user.click(within(dialog).getByRole("button", { name })),
    };
  };
  const LAZY = /Lazy consensus: A proposal passes/;
  const DO_OCRACY = /Do-ocracy: Whoever does the work/;

  test("each approach offers the shared scopes and its own", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const { chip } = await openScope(user, LAZY);
    for (const name of [
      "Everyday decisions",
      "Big decisions",
      "Changing this Rule",
      "Emergencies",
      "Shared money",
      "Spending",
      "Roles and working groups",
      "Projects",
      "Asking someone to leave",
    ]) {
      expect(chip(name)).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("button", { name: "Changing the Rule" }),
    ).not.toBeInTheDocument();
  });

  test("applicable-scope chips stay on the approach they were chosen for", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const lazy = await openScope(user, LAZY);
    expect(lazy.chip("Shared money")).toHaveAttribute("aria-pressed", "false");
    await lazy.press("Shared money");
    await lazy.press("Done");
    await lazy.press("Add to Rule");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const doOcracy = await openScope(user, DO_OCRACY);
    expect(doOcracy.chip("Shared money")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await doOcracy.press("Emergencies");
    await doOcracy.press("Done");
    await doOcracy.press("Add to Rule");

    const lazyAgain = await openScope(user, LAZY);
    expect(lazyAgain.chip("Shared money")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(lazyAgain.chip("Emergencies")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await lazyAgain.press("Done");
    await lazyAgain.press("Cancel");

    const doOcracyAgain = await openScope(user, DO_OCRACY);
    expect(doOcracyAgain.chip("Emergencies")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(doOcracyAgain.chip("Shared money")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
