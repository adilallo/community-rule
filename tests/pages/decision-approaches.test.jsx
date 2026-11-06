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
});

describe("Create flow decision-approaches page", () => {
  test("renders without error", () => {
    render(<DecisionApproachesScreen />);

    expect(
      screen.getByRole("heading", {
        name: "How does your group decide, for small things and for big ones?",
      }),
    ).toBeInTheDocument();
  });

  test("renders sidebar description with add link", () => {
    render(<DecisionApproachesScreen />);

    const addControl = screen.getByRole("button", {
      name: /^Add$/i,
    });
    expect(addControl).toBeInTheDocument();

    const description = addControl.parentElement;
    expect(description).not.toBeNull();
    expect(description?.textContent).toMatch(/Pick a card for each kind of decision/);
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
    const addControl = screen.getByRole("button", { name: /^Add$/i });
    expect(addControl).toBeInTheDocument();
    const description = addControl.parentElement;
    expect(description?.textContent).toMatch(/Pick a card for each kind of decision/);
    expect(description?.textContent).toMatch(/your own/);
  });

  test("renders message box with title and checkboxes", () => {
    render(<DecisionApproachesScreen />);

    const region = screen.getByRole("region", {
      name: "Make sure your Rule covers each of these",
    });
    expect(region).toBeInTheDocument();

    expect(
      within(region).getByRole("checkbox", {
        name: "Everyday decisions",
      }),
    ).toBeInTheDocument();
    expect(
      within(region).getByRole("checkbox", { name: "Shared money" }),
    ).toBeInTheDocument();
    expect(
      within(region).getByRole("checkbox", { name: "Spending" }),
    ).toBeInTheDocument();
    expect(
      within(region).getByRole("checkbox", {
        name: "Roles and working groups",
      }),
    ).toBeInTheDocument();
  });

  test("renders card stack with See all decision cards toggle", () => {
    render(<DecisionApproachesScreen />);

    expect(
      screen.getByRole("button", { name: "See all decision cards" }),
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
        name: /Decision speeds: We sort each decision/,
      }),
    ).toBeInTheDocument();
  });

  test("toggle expands and shows Show less", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const toggle = screen.getByRole("button", {
      name: "See all decision cards",
    });
    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: "Show less" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^add$/i })).toHaveLength(2);
  });

  test("expanded view reveals additional non-recommended approaches", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    expect(
      screen.queryByRole("button", { name: /^Consent \(sociocracy\):/ }),
    ).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", {
      name: "See all decision cards",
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
      screen.getByRole("button", { name: "See all decision cards" }),
    );

    const cardLabels = () =>
      screen
        .getAllByRole("button")
        .map((el) => el.getAttribute("aria-label") || "")
        .filter((label) => label.includes(": "));

    const labelsBefore = cardLabels();
    expect(labelsBefore[0]).toMatch(/^Decision speeds:/);
    expect(labelsBefore.some((label) => label.startsWith("Consent (sociocracy):"))).toBe(
      true,
    );

    await user.click(screen.getByRole("button", { name: /^Consent \(sociocracy\):/ }));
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

  test("opens approach fields editable without Customize", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "More options" }),
    );
    expect(
      screen.getByRole("menuitem", { name: "Customize" }),
    ).toBeInTheDocument();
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

  test("re-opening a selected approach shows Save and footer Deselect; Remove stays in the kebab", async () => {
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
      within(dialogAgain).getByRole("button", { name: "Save" }),
    ).toBeInTheDocument();

    await user.click(within(dialogAgain).getByRole("button", { name: "More options" }));
    expect(screen.getByRole("menuitem", { name: "Remove" })).toBeInTheDocument();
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
      name: /core principle/i,
    });
    await user.clear(principleField);
    await user.type(principleField, "Edited principle");
    await user.click(within(dialogAgain).getByRole("button", { name: "Save" }));
    await user.click(within(dialogAgain).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  test("Remove from the kebab deselects the approach", async () => {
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
      within(screen.getByRole("dialog")).getByRole("button", { name: "More options" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "Remove" }));

    expect(card).not.toHaveTextContent("SELECTED");
  });

  test("when editing a published rule, method modal kebab has no Duplicate", async () => {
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
    await user.click(
      within(dialog).getByRole("button", { name: "More options" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: "Duplicate" }),
    ).not.toBeInTheDocument();
  });

  test("message box checkboxes are interactive", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    const amendCheckbox = screen.getByRole("checkbox", {
      name: "Changing this Rule",
    });
    expect(amendCheckbox).not.toBeChecked();
    await user.click(amendCheckbox);
    expect(amendCheckbox).toBeChecked();
  });

  test("each approach modal includes the key-resource applicable-scope chips", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(dialog).getByRole("button", {
        name: "Select Changing the Rule",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: "Select Changing this Rule",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Select Shared money" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: "Select Big decisions",
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", {
        name: "Select Spending",
      }),
    ).toBeInTheDocument();
  });

  test("checking a key-resource box does not highlight that chip on an unselected approach", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("checkbox", { name: "Shared money" }),
    );

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyDialog = await screen.findByRole("dialog");
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(lazyDialog).getByRole("button", {
        name: "Select Shared money",
      }),
    ).toBeInTheDocument();
  });

  test("applicable-scope chips stay on the approach they were chosen for", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyDialog = await screen.findByRole("dialog");
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    await user.click(
      within(lazyDialog).getByRole("button", {
        name: "Select Shared money",
      }),
    );
    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).toBeChecked();
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Do-ocracy: Whoever does the work/,
      }),
    );
    const doocracyDialog = await screen.findByRole("dialog");
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(doocracyDialog).getByRole("button", {
        name: "Select Shared money",
      }),
    ).toBeInTheDocument();
    expect(
      within(doocracyDialog).queryByRole("button", {
        name: "Deselect Shared money",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).not.toBeChecked();
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).toBeChecked();

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyAgain = await screen.findByRole("dialog");
    await user.click(
      within(lazyAgain).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(lazyAgain).getByRole("button", {
        name: "Deselect Shared money",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).toBeChecked();
  });

  test("checking a key-resource box with a modal open selects that chip on the open approach only", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyDialog = await screen.findByRole("dialog");
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Do-ocracy: Whoever does the work/,
      }),
    );
    const doocracyDialog = await screen.findByRole("dialog");
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Shared money" }),
    );
    expect(
      within(doocracyDialog).getByRole("button", {
        name: "Deselect Shared money",
      }),
    ).toBeInTheDocument();
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Close" }),
    );
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyAgain = await screen.findByRole("dialog");
    await user.click(
      within(lazyAgain).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(lazyAgain).getByRole("button", {
        name: "Select Shared money",
      }),
    ).toBeInTheDocument();
  });

  test("highlighting a key-resource chip on a second approach does not rewrite the first", async () => {
    const user = userEvent.setup();
    render(<DecisionApproachesScreen />);

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyDialog = await screen.findByRole("dialog");
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    await user.click(
      within(lazyDialog).getByRole("button", {
        name: "Select Shared money",
      }),
    );
    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).toBeChecked();
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(lazyDialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Do-ocracy: Whoever does the work/,
      }),
    );
    const doocracyDialog = await screen.findByRole("dialog");
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Applicable scope" }),
    );
    await user.click(
      within(doocracyDialog).getByRole("button", {
        name: "Select Big decisions",
      }),
    );
    expect(
      screen.getByRole("checkbox", { name: "Big decisions" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).not.toBeChecked();
    expect(
      within(doocracyDialog).getByRole("button", {
        name: "Select Shared money",
      }),
    ).toBeInTheDocument();
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(doocracyDialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("checkbox", { name: "Shared money" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Big decisions" }),
    ).toBeChecked();

    await user.click(
      screen.getByRole("button", {
        name: /Lazy consensus: A proposal passes/,
      }),
    );
    const lazyAgain = await screen.findByRole("dialog");
    await user.click(
      within(lazyAgain).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(lazyAgain).getByRole("button", {
        name: "Deselect Shared money",
      }),
    ).toBeInTheDocument();
    expect(
      within(lazyAgain).getByRole("button", {
        name: "Select Big decisions",
      }),
    ).toBeInTheDocument();
    await user.click(
      within(lazyAgain).getByRole("button", { name: "Save" }),
    );
    await user.click(
      within(lazyAgain).getByRole("button", { name: "Close" }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Do-ocracy: Whoever does the work/,
      }),
    );
    const doocracyAgain = await screen.findByRole("dialog");
    await user.click(
      within(doocracyAgain).getByRole("button", { name: "Applicable scope" }),
    );
    expect(
      within(doocracyAgain).getByRole("button", {
        name: "Deselect Big decisions",
      }),
    ).toBeInTheDocument();
    expect(
      within(doocracyAgain).getByRole("button", {
        name: "Select Shared money",
      }),
    ).toBeInTheDocument();
  });
});
