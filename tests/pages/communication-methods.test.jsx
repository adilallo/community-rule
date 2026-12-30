import {
  forgetStoredDraft,
  renderWithStoredDraft as render,
  screen,
  within,
} from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import { describe, test, expect, afterEach } from "vitest";
import { useLayoutEffect } from "react";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";

const CUSTOM_POLICY_ID = "550e8400-e29b-41d4-a716-446655440000";

function CommunicationMethodsScreenWithState({ initial }) {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(initial);
  }, [replaceState, initial]);
  return <CommunicationMethodsScreen />;
}

afterEach(() => {
  forgetStoredDraft();
  sessionStorage.clear();
});

describe("Create flow communication-methods page", () => {
  test("clicking a card opens the Create modal", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const signalCards = screen.getAllByRole("button", {
      name: /Signal: We coordinate in encrypted Signal groups/,
    });
    await user.click(signalCards[0]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("Signal")).toBeInTheDocument();
    expect(within(dialog).getByText("Add to Rule")).toBeInTheDocument();
  });

  test("re-opening a selected method shows Cancel and Deselect, and no menu", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const signalCards = screen.getAllByRole("button", {
      name: /Signal: We coordinate in encrypted Signal groups/,
    });
    await user.click(signalCards[0]);
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );

    await user.click(signalCards[0]);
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
      within(dialogAgain).queryByRole("button", { name: /options/i }),
    ).not.toBeInTheDocument();
  });

  test("Deselect from the footer deselects the method", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const signalCards = screen.getAllByRole("button", {
      name: /Signal: We coordinate in encrypted Signal groups/,
    });
    await user.click(signalCards[0]);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Add to Rule",
      }),
    );

    expect(signalCards[0]).toHaveTextContent("SELECTED");

    await user.click(signalCards[0]);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Deselect",
      }),
    );

    expect(signalCards[0]).not.toHaveTextContent("SELECTED");
  });

  test("unselected preset method fields are editable", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const signalCards = screen.getAllByRole("button", {
      name: /Signal: We coordinate in encrypted Signal groups/,
    });
    await user.click(signalCards[0]);

    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Core principle and scope" }),
    );
    const textbox = within(dialog).getAllByRole("textbox")[0];
    expect(textbox).not.toBeDisabled();
  });

  test("an own card with no text yet opens with a name and an empty box", async () => {
    const user = userEvent.setup();
    render(
      <CommunicationMethodsScreenWithState
        initial={{
          selectedCommunicationMethodIds: [CUSTOM_POLICY_ID],
          customMethodCardMetaById: {
            [CUSTOM_POLICY_ID]: { label: "My policy", supportText: "Desc" },
          },
        }}
      />,
    );

    await user.click(
      screen.getAllByRole("button", { name: /My policy: Desc/ })[0],
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("textbox", { name: "Name this agreement" }),
    ).toHaveValue("My policy");
    const box = within(dialog).getByRole("textbox", {
      name: "What does your community do?",
    });
    expect(box).toHaveValue("");
    expect(box).toBeEnabled();
  });

  test("compact stack shows seven cards and See all search", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const compactCards = screen
      .getAllByRole("button")
      .filter((el) => (el.getAttribute("aria-label") || "").includes(": "));
    expect(compactCards).toHaveLength(7);
    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "See all communication agreements" }),
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(
      screen.getByRole("searchbox", { name: "Search these agreements" }),
      "chat",
    );
    const found = screen
      .getAllByRole("button")
      .map((el) => el.getAttribute("aria-label") || "")
      .filter((label) => label.includes(": "));
    expect(found[0]).toMatch(/^Chat channels:/);
    expect(found.some((label) => label.startsWith("Signal:"))).toBe(true);
  });

  test("renders without error", () => {
    render(<CommunicationMethodsScreen />);

    expect(
      screen.getByRole("heading", {
        name: "How does your community talk, meet and keep its records?",
      }),
    ).toBeInTheDocument();
  });

  test("renders HeaderLockup and CardStack content", () => {
    render(<CommunicationMethodsScreen />);

    expect(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "See all communication agreements" }),
    ).toBeInTheDocument();
  });

  test("with a finalized custom policy, the last tile still opens an empty own card", async () => {
    const user = userEvent.setup();
    render(
      <CommunicationMethodsScreenWithState
        initial={{
          selectedCommunicationMethodIds: [CUSTOM_POLICY_ID],
          customMethodCardMetaById: {
            [CUSTOM_POLICY_ID]: { label: "My policy", supportText: "Desc" },
          },
        }}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Remove policy" }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "Your own agreement" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("textbox", { name: "Name this agreement" }),
    ).toHaveValue("");
  });

  test("See all shows the full deck and leaves no toggle", async () => {
    const user = userEvent.setup();
    render(<CommunicationMethodsScreen />);

    const toggle = screen.getByRole("button", {
      name: "See all communication agreements",
    });
    await user.click(toggle);

    expect(toggle).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "How does your community talk, meet and keep its records?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    ).toBeInTheDocument();
  });

  test("opening Create modal for custom policy shows saved field blocks editable", async () => {
    const user = userEvent.setup();
    const initial = {
      selectedCommunicationMethodIds: [CUSTOM_POLICY_ID],
      methodSectionsPinCommitted: { communication: true },
      customMethodCardMetaById: {
        [CUSTOM_POLICY_ID]: { label: "My policy", supportText: "Support copy" },
      },
      customMethodCardFieldBlocksById: {
        [CUSTOM_POLICY_ID]: [
          {
            kind: "text",
            id: "f1",
            blockTitle: "Guidelines",
            placeholderText: "Enter norms here",
          },
        ],
      },
    };
    render(<CommunicationMethodsScreenWithState initial={initial} />);

    const policyTiles = screen.getAllByRole("button", {
      name: /My policy: Support copy/,
    });
    await user.click(policyTiles[0]);

    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Guidelines" }),
    );
    const textarea = within(dialog).getByRole("textbox", {
      name: "What does your community do?",
    });
    expect(textarea).not.toBeDisabled();
    expect(textarea).toHaveValue("Enter norms here");
  });

  test("opening Create modal for custom policy shows its choices and lets a tap leave one out", async () => {
    const user = userEvent.setup();
    const initial = {
      selectedCommunicationMethodIds: [CUSTOM_POLICY_ID],
      methodSectionsPinCommitted: { communication: true },
      customMethodCardMetaById: {
        [CUSTOM_POLICY_ID]: { label: "My policy", supportText: "Support copy" },
      },
      customMethodCardFieldBlocksById: {
        [CUSTOM_POLICY_ID]: [
          {
            kind: "badges",
            id: "b1",
            blockTitle: "Choose channels",
            options: ["Alpha", "Beta"],
          },
        ],
      },
    };
    render(<CommunicationMethodsScreenWithState initial={initial} />);

    const policyTiles = screen.getAllByRole("button", {
      name: /My policy: Support copy/,
    });
    await user.click(policyTiles[0]);

    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Choose channels" }),
    );
    const alpha = within(dialog).getByRole("button", { name: "Alpha" });
    const beta = within(dialog).getByRole("button", { name: "Beta" });
    expect(alpha).toHaveAttribute("aria-pressed", "true");
    expect(beta).toHaveAttribute("aria-pressed", "true");

    await user.click(beta);
    expect(beta).toHaveAttribute("aria-pressed", "false");
    expect(alpha).toHaveAttribute("aria-pressed", "true");
  });

  test("editing custom policy field blocks updates draft state after Save", async () => {
    const user = userEvent.setup();
    let latest = {};
    function Probe({ initial }) {
      const { replaceState, state } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState(initial);
      }, [replaceState, initial]);
      useLayoutEffect(() => {
        latest = state;
      }, [state]);
      return <CommunicationMethodsScreen />;
    }
    const initial = {
      selectedCommunicationMethodIds: [CUSTOM_POLICY_ID],
      customMethodCardMetaById: {
        [CUSTOM_POLICY_ID]: { label: "My policy", supportText: "Support copy" },
      },
      customMethodCardFieldBlocksById: {
        [CUSTOM_POLICY_ID]: [
          {
            kind: "text",
            id: "f1",
            blockTitle: "Guidelines",
            placeholderText: "Original",
          },
        ],
      },
    };
    render(<Probe initial={initial} />);

    const policyTiles = screen.getAllByRole("button", {
      name: /My policy: Support copy/,
    });
    await user.click(policyTiles[0]);
    const dialog = screen.getByRole("dialog");

    await user.click(
      within(dialog).getByRole("button", { name: "Guidelines" }),
    );
    const textarea = within(dialog).getByRole("textbox", {
      name: "What does your community do?",
    });
    await user.clear(textarea);
    await user.type(textarea, "Updated norms");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));

    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    const row = latest.customMethodCardFieldBlocksById?.[CUSTOM_POLICY_ID]?.[0];
    expect(row).toMatchObject({
      kind: "text",
      placeholderText: "Updated norms",
    });
  });
});
