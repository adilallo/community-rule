import {
  useEffect,
  useLayoutEffect,
  type ComponentType,
  type ReactNode,
} from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import { ConflictManagementScreen } from "../../app/(app)/create/screens/card/ConflictManagementScreen";
import { MembershipMethodsScreen } from "../../app/(app)/create/screens/card/MembershipMethodsScreen";
import { DecisionApproachesScreen } from "../../app/(app)/create/screens/right-rail/DecisionApproachesScreen";
import LiveRegions from "../../app/_components/LiveRegions";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CreateFlowToast,
  CreateFlowToastProvider,
} from "../../app/(app)/create/context/CreateFlowToastContext";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { clearCardWordsOf } from "../../app/(app)/create/utils/openCardStorage";
import { prepareFreshCreateFlowEntrySync } from "../../app/(app)/create/utils/prepareFreshCreateFlowEntry";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  communicationPresetFor,
  decisionApproachPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import * as uploadToServer from "../../lib/create/uploadToServer";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import wizard from "../../messages/en/create/customRule/customMethodCardWizard.json";
import draftField from "../../messages/en/create/draftField.json";
import { textOnlyRule } from "../fixtures/textOnlyRule";
import { mockReducedMotion } from "../utils/reducedMotion";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";
import {
  act,
  dispatchBeforeUnload,
  forgetStoredDraft,
  renderWithStoredDraft as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

vi.mock("../../lib/create/uploadToServer", { spy: true });

const OWN_CARD = "550e8400-e29b-41d4-a716-446655440000";

const SAVED_SIGNAL: CreateFlowState = {
  selectedCommunicationMethodIds: ["signal"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "Saved principle",
      logisticsAdmin: "Saved logistics",
      codeOfConduct: "Saved norms",
    },
  },
};

const CHANGED = "Keep your changes to this agreement?";
const WRITTEN = "Keep the agreement you wrote?";

let state: CreateFlowState = {};
let change: ReturnType<typeof useCreateFlow>["replaceState"];
let user: UserEvent;

function Deck({
  Screen,
  draft,
}: {
  Screen: ComponentType;
  draft: CreateFlowState;
}) {
  const { state: current, replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(draft);
  }, [replaceState, draft]);
  useEffect(() => {
    state = current;
    change = replaceState;
  }, [current, replaceState]);
  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1}>
      <Screen />
    </main>
  );
}

function openDeck(Screen: ComponentType, draft: CreateFlowState = {}) {
  return render(<Deck Screen={Screen} draft={draft} />);
}

const cardOnDeck = (id: string) =>
  document.querySelector<HTMLElement>(`[data-card-id="${id}"]`)!;

const dialog = () => screen.getByRole("dialog");
const button = (name: string) => within(dialog()).getByRole("button", { name });
const noButton = (name: string | RegExp) =>
  expect(
    within(dialog()).queryByRole("button", { name }),
  ).not.toBeInTheDocument();
const press = (name: string) => user.click(button(name));
const box = () => within(dialog()).getByRole("textbox");

async function openCard(id: string) {
  if (!cardOnDeck(id)) {
    await user.click(screen.getByRole("button", { name: /^See all/ }));
  }
  await user.click(cardOnDeck(id));
  return dialog();
}

/** Answers the question about leaving, which stands over the open card. */
async function answer(question: string, choice: string) {
  await user.click(
    within(await screen.findByRole("dialog", { name: question })).getByRole(
      "button",
      { name: choice },
    ),
  );
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
}

/** The section rows of the open card, without the row that adds one. */
const rows = () =>
  [...dialog().querySelectorAll<HTMLElement>('[id^="card-part-"]')].map((row) =>
    row.getAttribute("aria-label"),
  );

async function replaceWords(text: string) {
  await user.clear(box());
  await user.type(box(), text);
}

function copyOf(document: Record<string, unknown>) {
  return createFlowStateFromPublishedRule({
    id: "rule-1",
    title: "Tern Street Tool Library",
    summary: null,
    document: normalizePublishedDocumentForEdit(document),
  });
}

beforeEach(() => {
  state = {};
  user = userEvent.setup();
});

afterEach(() => {
  forgetStoredDraft();
  sessionStorage.clear();
});

describe("the tick of a section", () => {
  afterEach(() => mockReducedMotion(true));
  const mark = (name: string) =>
    button(name).querySelector("[data-mark]")?.getAttribute("data-mark");

  it("comes a moment after Done, and is there at once the next time", async () => {
    mockReducedMotion(false);
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("How it works");
    await press("Done");
    expect(button("How it works")).toHaveAccessibleDescription(/^Finished/);
    expect(mark("How it works")).toBe("open");
    await waitFor(() => expect(mark("How it works")).toBe("finished"));

    await press("Norms");
    await press("Done");
    expect(mark("How it works")).toBe("finished");
    expect(mark("Norms")).toBe("open");
    await waitFor(() => expect(mark("Norms")).toBe("finished"));
  });

  it("is there when the list returns with reduced motion", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("How it works");
    await press("Done");
    expect(mark("How it works")).toBe("finished");
  });

  it("stands from the start on a card that is in the Rule", async () => {
    mockReducedMotion(false);
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    expect(mark("How it works")).toBe("finished");
  });
});

describe("what a screen reader hears of Add to Rule and Deselect", () => {
  const ADDED = "Added to your Rule";
  const REMOVED = "Removed from your Rule";
  /** Every polite line and every alert about the Rule, a moment after the press. */
  async function heard() {
    await act(() => new Promise((resolve) => setTimeout(resolve, 150)));
    return [
      ...document.querySelectorAll('[aria-live="polite"] p, [role=alert]'),
    ]
      .map((line) => line.querySelector("p")?.textContent ?? line.textContent)
      .filter((line) => line?.includes("your Rule"));
  }
  const WithToasts = ({ children }: { children?: ReactNode }) => (
    <CreateFlowToastProvider>
      {children}
      <CommunicationMethodsScreen />
      <LiveRegions />
    </CreateFlowToastProvider>
  );
  const WithError = () => (
    <WithToasts>
      <CreateFlowToast title="We couldn’t save." status="danger" />
    </WithToasts>
  );

  it("says once that an agreement was added, with the focus on its card", async () => {
    openDeck(WithToasts);
    await openCard("signal");
    await press("Add to Rule");
    expect(await heard()).toEqual([ADDED]);
    expect(cardOnDeck("signal")).toHaveFocus();
  });

  it("does not say it of changes to an agreement in the Rule", async () => {
    openDeck(WithToasts, SAVED_SIGNAL);
    await openCard("signal");
    await press("Norms");
    await replaceWords("Ask first.");
    await press("Done");
    await press("Save");
    expect(await heard()).toEqual([]);
    expect(cardOnDeck("signal")).toHaveFocus();
  });

  it("says once that an agreement was removed: the notice itself", async () => {
    openDeck(WithToasts, SAVED_SIGNAL);
    await openCard("signal");
    await press("Deselect");
    expect(await heard()).toEqual(["Signal was removed from your Rule."]);
    expect(cardOnDeck("signal")).toHaveFocus();
  });

  it("says it in plain words while an error hides the notice", async () => {
    openDeck(WithError, SAVED_SIGNAL);
    await openCard("signal");
    await press("Deselect");
    expect(await heard()).toEqual([REMOVED]);
    expect(cardOnDeck("signal")).toHaveFocus();
  });
});

describe("the Selected tag on the deck", () => {
  afterEach(() => mockReducedMotion(true));
  const tag = () => within(cardOnDeck("signal")).queryByText("SELECTED");

  it("fades in once the dialog is gone", async () => {
    mockReducedMotion(false);
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Add to Rule");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(tag()).not.toBeInTheDocument();
    await waitFor(() => expect(tag()).toBeInTheDocument());
    expect(cardOnDeck("signal").querySelector(".motion-fade")).toContainElement(
      tag(),
    );
  });

  it("is there at once with reduced motion", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Add to Rule");
    expect(tag()).toBeInTheDocument();
  });
});

describe("a library card", () => {
  it.each([
    [
      "signal",
      CommunicationMethodsScreen,
      ["Core principle and scope", "How it works", "Norms"],
    ],
    [
      "open-admission",
      MembershipMethodsScreen,
      ["Who it covers and why", "How it works", "Expectations and limits"],
    ],
    [
      "lazy-consensus",
      DecisionApproachesScreen,
      [
        "Core principle",
        "Applicable scope",
        "Consensus level",
        "Step-by-step instructions",
        "Objections and deadlocks",
      ],
    ],
    [
      "conflict-ladder",
      ConflictManagementScreen,
      [
        "Core principle",
        "Applicable scope",
        "How it works",
        "Protections and fallbacks",
      ],
    ],
  ] as [string, ComponentType, string[]][])(
    "opens %s as the list of its sections",
    async (id, Screen, sections) => {
      openDeck(Screen);
      await openCard(id);
      expect(rows()).toEqual(sections);
      expect(button("Add your own section")).toHaveAccessibleDescription(
        "Text, choices, a file or a percentage",
      );
      expect(button("Add to Rule")).toBeEnabled();
      noButton("Deselect");
      noButton("Cancel");
      noButton(/options/i);
    },
  );

  it("opens with the library's words in every section and saves a change", async () => {
    const library = communicationPresetFor("signal");
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    noButton("Generate draft");
    noButton("Go back to the library version");
    for (const [name, words] of [
      ["Core principle and scope", library.corePrinciple],
      ["How it works", library.logisticsAdmin],
      ["Norms", library.codeOfConduct],
    ]) {
      expect(button(name)).toHaveAccessibleDescription(
        `Has words you have not opened yet. ${words}`,
      );
    }

    const row = "Core principle and scope";
    await press(row);
    expect(within(dialog()).getByRole("heading", { name: row })).toHaveFocus();
    expect(box()).toHaveValue(library.corePrinciple);
    noButton("Generate draft");
    await replaceWords("Custom principle");
    await press("Done");
    expect(button(row)).toHaveFocus();
    expect(button(row)).toHaveAccessibleDescription(
      "Finished. Custom principle",
    );

    await press("Add to Rule");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(state.communicationMethodDetailsById?.signal).toEqual({
      ...library,
      corePrinciple: "Custom principle",
    });
    expect(state.customMethodCardMetaById?.signal).toBeUndefined();
  });

  it("joins the Rule untouched with the library's words, and is not called changed", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Add to Rule");
    expect(state.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(state.communicationMethodDetailsById?.signal).toEqual(
      communicationPresetFor("signal"),
    );
    await openCard("signal");
    expect(button("Norms")).toHaveAccessibleDescription(
      `Finished. ${communicationPresetFor("signal").codeOfConduct}`,
    );
    expect(button("Cancel")).toBeInTheDocument();
    noButton("Go back to the library version");
    noButton("Generate draft");
  });

  it("offers the library's words back for a section that was emptied", async () => {
    const { codeOfConduct } = communicationPresetFor("signal");
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Norms");
    await user.clear(box());
    await press("Done");
    expect(button("Norms")).toHaveAccessibleDescription(
      "Nothing written yet. What do we always do or never do?",
    );
    await press("Go back to the library version");
    expect(button("Norms")).toHaveAccessibleDescription(
      `Finished. ${codeOfConduct}`,
    );
  });

  it("leaves empty sections of a saved Rule empty, with the way back at hand", async () => {
    const empty = { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" };
    openDeck(CommunicationMethodsScreen, {
      selectedCommunicationMethodIds: ["signal"],
      communicationMethodDetailsById: { signal: empty },
    });
    await openCard("signal");
    expect(button("Norms")).toHaveAccessibleDescription(
      "Nothing written yet. What do we always do or never do?",
    );
    expect(button("Cancel")).toBeInTheDocument();
    await press("Go back to the library version");
    await press("Save");
    expect(state.communicationMethodDetailsById?.signal).toEqual(
      communicationPresetFor("signal"),
    );
  });

  it("walks through its sections with Next section", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    for (const name of ["How it works", "Norms"]) {
      await press("Next section");
      expect(
        within(dialog()).getByRole("heading", { name }),
      ).toBeInTheDocument();
      expect(box()).toHaveFocus();
    }
    noButton("Next section");
    await press("Back to Signal");
    expect(button("Norms")).toHaveFocus();
  });

  it("puts the focus on the title of a next section without a text box", async () => {
    openDeck(DecisionApproachesScreen);
    await openCard("lazy-consensus");
    await press("Core principle");
    for (const name of ["Applicable scope", "Consensus level"]) {
      await press("Next section");
      expect(within(dialog()).getByRole("heading", { name })).toHaveFocus();
    }
    await press("Next section");
    expect(box()).toHaveFocus();
  });

  it("starts a section at its top and comes back to the same place in the list", async () => {
    const scroller = () =>
      button("Norms").closest<HTMLElement>(".overflow-y-auto")!;
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    const list = scroller();
    list.scrollTop = 120;
    await press("Norms");
    expect(list.scrollTop).toBe(0);
    await replaceWords("Ask first.");
    list.scrollTop = 40;
    await press("Done");
    expect(scroller()).toBe(list);
    expect(list.scrollTop).toBe(120);
    expect(button("Norms")).toHaveFocus();
    expect(button("Norms")).toHaveAccessibleDescription("Finished. Ask first.");
  });

  it("says under its summary why it fits, and in a section names only the agreement", async () => {
    openDeck(CommunicationMethodsScreen, {
      selectedOrganizationTypeIds: ["mutualAid"],
      selectedCommunitySizeIds: ["sixteenToFifty"],
    });
    const id =
      document.querySelector<HTMLElement>("[data-card-id]")!.dataset.cardId!;
    await openCard(id);
    const fit = within(dialog()).getByText(
      "Recommended. Fits a mutual aid group.",
    );
    expect(fit).toHaveClass(
      "text-x-small-paragraph",
      "text-[color:var(--color-content-default-tertiary)]",
    );
    expect(fit.children).toHaveLength(0);
    expect(fit).not.toHaveClass("truncate");
    expect(button("Add to Rule")).not.toHaveAccessibleDescription();
    expect(cardOnDeck(id)).toHaveTextContent(
      fit.previousElementSibling!.textContent!,
    );
    await press("How it works");
    expect(dialog()).toHaveAccessibleName("How it works");
    expect(within(dialog()).queryByText(/^Recommended/)).toBeNull();
  });

  it.each([
    [
      "hierarchical-decision-making",
      DecisionApproachesScreen,
      "It is written for a business run by its owners.",
    ],
    ["one-person-one-account", MembershipMethodsScreen, undefined],
  ])(
    "says under the summary of %s only what speaks against it",
    async (id, Screen, reason) => {
      openDeck(Screen, {
        selectedOrganizationTypeIds: ["mutualAid"],
        selectedCommunitySizeIds: ["sixteenToFifty"],
        selectedScaleIds: ["local"],
      });
      await openCard(id);
      const against = within(dialog()).queryByText(/recommended/i);
      if (!reason) {
        expect(against).toBeNull();
        expect(button("Add to Rule")).not.toHaveAccessibleDescription();
        return;
      }
      const white = "text-[color:var(--color-content-default-primary)]";
      const gray = "text-[color:var(--color-content-default-tertiary)]";
      expect(against).toHaveTextContent(/^Not recommended for your group\.$/);
      expect(against).toHaveClass(white);
      const line = against!.parentElement!;
      expect(line).toHaveTextContent(
        `Not recommended for your group. ${reason}`,
      );
      expect(line).toHaveClass("text-x-small-paragraph", gray);
      expect(line).not.toHaveClass("truncate");
      expect(cardOnDeck(id)).toHaveTextContent(
        line.previousElementSibling!.textContent!,
      );
      expect(button("Add to Rule")).toHaveAccessibleDescription(
        `Not recommended for your group. ${reason}`,
      );

      await press("Add to Rule");
      await openCard(id);
      expect(
        within(dialog()).getByText("Not recommended for your group."),
      ).toBeInTheDocument();
      await press("Edit name and summary");
      await user.type(
        within(dialog()).getByRole("textbox", { name: "Name" }),
        "!",
      );
      await press("Done");
      expect(button("Save")).not.toHaveAccessibleDescription();
    },
  );

  it("says under a section whose words it holds", async () => {
    openDeck(DecisionApproachesScreen);
    await openCard("weighted-voting");
    await press("Core principle");
    expect(box()).toHaveAccessibleDescription(draftField.firstDraft);
    await user.type(box(), " We agreed on this in May.");
    expect(box()).toHaveAccessibleDescription(draftField.communityWords);
    await user.clear(box());
    expect(dialog()).not.toHaveTextContent(draftField.communityWords);
    await press("Done");

    const scope = () =>
      within(dialog()).getByRole("group", { name: "What does this cover?" });
    await press("Applicable scope");
    expect(scope()).toHaveAccessibleDescription(draftField.firstDraft);
    await press("Token votes");
    expect(scope()).toHaveAccessibleDescription(draftField.communityWords);
    await press("Token votes");
    expect(scope()).toHaveAccessibleDescription(draftField.firstDraft);
  });

  it.each([
    ["token-votes-for-everyday-decisions", "percent of the token votes cast"],
    ["token-votes-for-big-decisions", "percent of the token votes cast"],
    ["weighted-voting", "percent of the weight cast"],
    ["majority-rule", "percent of the members who vote"],
  ])("names what %s counts beside the number", async (id, unit) => {
    openDeck(DecisionApproachesScreen, {
      selectedDecisionApproachIds: [id],
    });
    await openCard(id);
    await press("Consensus level");
    expect(box()).toHaveAccessibleName(`How many of us have to agree? ${unit}`);
  });

  it("calls the steps a first draft after only the consensus level moved", async () => {
    openDeck(DecisionApproachesScreen);
    await openCard("consensus-decision-making");
    await press("Consensus level");
    await replaceWords("80");
    await press("Done");
    await press("Step-by-step instructions");
    expect(box()).toHaveAccessibleDescription(draftField.firstDraft);
  });

  it("shows a note to the writer beside the box, never as its text", async () => {
    openDeck(MembershipMethodsScreen, {
      selectedMembershipMethodIds: ["worker-owner-candidacy"],
    });
    await openCard("worker-owner-candidacy");
    await press("How it works");
    expect(box()).toHaveValue("");
    expect(box()).toHaveAccessibleDescription(
      /Candidacy runs from six months to three years/,
    );
  });
});

describe("a card in the Rule", () => {
  it("opens with its saved words and closes with Cancel until they change", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    expect(button("How it works")).toHaveAccessibleDescription(
      "Finished. Saved logistics",
    );
    expect(button("Deselect")).toBeInTheDocument();
    noButton("Add to Rule");
    noButton("Save");
    await press("Cancel");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("puts Save in the place of Cancel once something changed", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Core principle and scope");
    expect(box()).toHaveValue("Saved principle");
    await replaceWords("Edited principle");
    await press("Done");
    noButton("Cancel");
    await press("Save");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.communicationMethodDetailsById?.signal).toEqual({
      corePrinciple: "Edited principle",
      logisticsAdmin: "Saved logistics",
      codeOfConduct: "Saved norms",
    });
  });

  it("comes back with its words after Deselect and Undo", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Deselect");
    expect(state.selectedCommunicationMethodIds).toEqual([]);
    expect(cardOnDeck("signal")).not.toHaveTextContent("SELECTED");
    expect(
      screen.getByText("Signal was removed from your Rule."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Close" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(state).toMatchObject(SAVED_SIGNAL);
    expect(cardOnDeck("signal")).toHaveTextContent("SELECTED");
    expect(cardOnDeck("signal")).toHaveFocus();
    expect(
      screen.queryByText("Signal was removed from your Rule."),
    ).not.toBeInTheDocument();
  });

  it.each(["closing it with Keep", "Done"])(
    "comes back with its unsaved words after %s, Deselect and Undo",
    async (path) => {
      const { unmount } = openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
      await openCard("signal");
      await press("Core principle and scope");
      await replaceWords("Edited principle");
      await press("Done");
      if (path !== "Done") {
        await press("Close");
        await answer(CHANGED, "Keep");
        await openCard("signal");
      }

      for (let round = 0; round < 2; round += 1) {
        await press("Deselect");
        await user.click(screen.getByRole("button", { name: "Undo" }));
        expect(state).toMatchObject(SAVED_SIGNAL);
        await openCard("signal");
        expect(button("Core principle and scope")).toHaveAccessibleDescription(
          "Finished. Edited principle",
        );
      }
      await press("Deselect");
      await user.click(screen.getByRole("button", { name: "Undo" }));
      unmount();

      openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await openCard("signal");
      expect(button("Core principle and scope")).toHaveAccessibleDescription(
        "Finished. Edited principle",
      );
      expect(state).toMatchObject(SAVED_SIGNAL);
      await press("Save");
      expect(state.communicationMethodDetailsById?.signal?.corePrinciple).toBe(
        "Edited principle",
      );
    },
  );

  it("leaves no words behind when Deselect is not undone", async () => {
    const { unmount } = openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("Edited principle");
    await press("Done");
    await press("Close");
    await answer(CHANGED, "Keep");
    await openCard("signal");
    await press("Deselect");

    const opensWithLibraryWords = async () => {
      await openCard("signal");
      expect(button("Add to Rule")).toBeInTheDocument();
      expect(button("Core principle and scope")).toHaveAccessibleDescription(
        `Has words you have not opened yet. ${communicationPresetFor("signal").corePrinciple}`,
      );
      await press("Close");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    };
    await opensWithLibraryWords();
    // It stays until someone leaves the step.
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    unmount();
    openDeck(CommunicationMethodsScreen);
    await opensWithLibraryWords();
  });

  it("keeps the newer words when it was opened again before Undo", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("Older words");
    await press("Done");
    await press("Deselect");
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("Newer words");
    await press("Done");
    await press("Close");
    await answer(CHANGED, "Keep");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    await openCard("signal");
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. Newer words",
    );
  });

  it("offers no Undo once it is in the Rule again", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Deselect");
    await openCard("signal");
    await press("Add to Rule");
    expect(state.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(
      screen.queryByRole("button", { name: "Undo" }),
    ).not.toBeInTheDocument();
  });

  it("comes back into view and takes the focus when a search hides it", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Deselect");
    if (!screen.queryByRole("button", { name: "Search" })) {
      await user.click(screen.getByRole("button", { name: /^See all/ }));
    }
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(cardOnDeck("signal")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(cardOnDeck("signal")).toHaveFocus();
  });

  it("starts over without the words that Undo brought back", async () => {
    const { unmount } = openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("Edited principle");
    await press("Done");
    await press("Deselect");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    unmount();
    prepareFreshCreateFlowEntrySync();
    clearCardWordsOf(undefined);

    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    expect(button("Core principle and scope")).not.toHaveAccessibleDescription(
      /principle$/,
    );
  });

  it("goes back to the library version and can undo that", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Go back to the library version");
    expect(button("How it works")).not.toHaveAccessibleDescription(
      /Saved logistics/,
    );
    await press("Undo");
    expect(button("How it works")).toHaveAccessibleDescription(
      "Finished. Saved logistics",
    );
    noButton("Save");
  });

  it("keeps its sections when only its name was changed", async () => {
    const details = communicationPresetFor("video-meetings");
    openDeck(CommunicationMethodsScreen, {
      selectedCommunicationMethodIds: ["video-meetings"],
      customMethodCardMetaById: {
        "video-meetings": { label: "Sunday call", supportText: "We call." },
      },
      communicationMethodDetailsById: { "video-meetings": details },
    });
    await openCard("video-meetings");
    expect(
      within(dialog()).getByRole("heading", { name: "Sunday call" }),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(3);
    await press("Core principle and scope");
    expect(box()).toHaveValue(details.corePrinciple);
  });
});

describe("Enter in a name", () => {
  it("goes back to the agreement, as Done does", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await user.click(cardOnDeck("signal"));
    await press("Edit name and summary");
    const name = within(dialog()).getByRole("textbox", { name: "Name" });
    await user.clear(name);
    await user.type(name, "Our phone tree{Enter}");
    expect(button("Edit name and summary")).toHaveFocus();
    expect(
      within(dialog()).getByRole("heading", { name: "Our phone tree" }),
    ).toBeInTheDocument();
  });

  it("adds an agreement the community writes, and only once it has a name", async () => {
    openDeck(CommunicationMethodsScreen);
    await user.click(screen.getByRole("button", { name: /^See all/ }));
    await user.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );
    const name = within(dialog()).getByRole("textbox", {
      name: "Name this agreement",
    });
    await user.type(name, "{Enter}");
    expect(dialog()).toBeInTheDocument();
    await user.type(name, "Radio net{Enter}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(state.selectedCommunicationMethodIds).toHaveLength(1);
  });

  it.each([
    ["communication", CommunicationMethodsScreen],
    ["membership", MembershipMethodsScreen],
    ["decisions", DecisionApproachesScreen],
    ["conflict", ConflictManagementScreen],
  ])(
    "starts an agreement with the name a search did not find in %s",
    async (_deck, Screen) => {
      openDeck(Screen);
      await user.click(screen.getByRole("button", { name: /^See all/ }));
      await user.click(screen.getByRole("button", { name: "Search" }));
      await user.type(screen.getByRole("searchbox"), "Radio net");
      expect(
        screen.getByRole("heading", {
          name: "No agreement matches “Radio net”",
        }),
      ).toBeInTheDocument();
      expect(document.querySelector("[data-card-id]")).toBeNull();
      await user.click(
        screen.getByRole("button", { name: "Write your own agreement" }),
      );
      expect(
        within(dialog()).getByRole("textbox", { name: "Name this agreement" }),
      ).toHaveValue("Radio net");
    },
  );
});

describe("the name of a card", () => {
  const nameField = () =>
    within(dialog()).getByRole("textbox", { name: "Name" });

  it("changes in the dialog, on the deck and in the Rule", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    const [close, edit] = within(dialog()).getAllByRole("button");
    expect(close).toHaveAccessibleName("Close");
    expect(edit).toBe(button("Edit name and summary"));
    await press("Edit name and summary");
    expect(nameField()).toHaveValue("Signal");
    noButton("Edit name and summary");
    await user.clear(nameField());
    await user.type(nameField(), "Our phone tree");
    await press("Done");
    expect(button("Edit name and summary")).toHaveFocus();
    expect(
      within(dialog()).getByRole("heading", { name: "Our phone tree" }),
    ).toBeInTheDocument();
    await press("Save");
    expect(state.customMethodCardMetaById?.signal?.label).toBe(
      "Our phone tree",
    );
    expect(cardOnDeck("signal")).toHaveTextContent("Our phone tree");
  });

  it("goes back to the old one when it is left empty", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Edit name and summary");
    await user.clear(nameField());
    await press("Done");
    expect(
      within(dialog()).getByRole("heading", { name: "Signal" }),
    ).toBeInTheDocument();
    noButton("Save");
  });
});

describe("closing a card", () => {
  it("asks nothing when nothing changed", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    expect(dispatchBeforeUnload()).toBe(false);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.selectedCommunicationMethodIds ?? []).toEqual([]);
    expect(state.communicationMethodDetailsById).toBeUndefined();
  });

  it("goes back to the list first, then asks whether to keep new words", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("New principle");
    expect(dispatchBeforeUnload()).toBe(true);
    await user.keyboard("{Escape}");
    expect(button("Core principle and scope")).toHaveFocus();
    await user.keyboard("{Escape}");

    const question = await screen.findByRole("dialog", { name: CHANGED });
    expect(question).toHaveTextContent(
      "What you wrote stays in this agreement. It does not go in your Rule until you add or save the agreement.",
    );
    expect(
      within(question)
        .getAllByRole("button")
        .map((el) => el.textContent)
        .filter(Boolean),
    ).toEqual(["Discard", "Keep"]);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: CHANGED }),
      ).not.toBeInTheDocument(),
    );
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. New principle",
    );
  });

  it("brings kept words back, and Discard removes them", async () => {
    const { unmount } = openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("New principle");
    await press("Done");
    await press("Close");
    await answer(CHANGED, "Keep");
    expect(state.selectedCommunicationMethodIds ?? []).toEqual([]);
    expect(state.communicationMethodDetailsById).toBeUndefined();

    // A later visit starts with an empty page and a new tab.
    unmount();
    sessionStorage.clear();
    openDeck(CommunicationMethodsScreen);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await openCard("signal");
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. New principle",
    );

    await press("Close");
    await answer(CHANGED, "Discard");
    await openCard("signal");
    expect(button("Core principle and scope")).not.toHaveAccessibleDescription(
      /New principle/,
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves the words in the Rule alone, whichever way it is answered", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("Edited principle");
    await press("Done");
    await press("Close");
    await answer(CHANGED, "Keep");
    expect(state).toMatchObject(SAVED_SIGNAL);

    await openCard("signal");
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. Edited principle",
    );
    await press("Close");
    await answer(CHANGED, "Discard");
    expect(state).toMatchObject(SAVED_SIGNAL);
    await openCard("signal");
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. Saved principle",
    );
  });

  it("forgets the kept words once they are in the Rule", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("New principle");
    await press("Done");
    await press("Close");
    await answer(CHANGED, "Keep");
    await openCard("signal");
    await press("Add to Rule");
    expect(state.communicationMethodDetailsById?.signal?.corePrinciple).toBe(
      "New principle",
    );
    await openCard("signal");
    await press("Deselect");
    await openCard("signal");
    expect(button("Core principle and scope")).not.toHaveAccessibleDescription(
      /New principle/,
    );
  });

  it("keeps an agreement written from nothing until its own tile is pressed again", async () => {
    openDeck(CommunicationMethodsScreen);
    const tile = () =>
      screen.getByRole("button", { name: /^Write your own agreement/ });
    const name = () =>
      within(dialog()).getByRole("textbox", { name: "Name this agreement" });
    await user.click(tile());
    await user.type(name(), "Radio net");
    await user.keyboard("{Escape}");
    expect(
      await screen.findByText(
        "It is not in your Rule yet. If you discard it you will lose what you wrote.",
      ),
    ).toBeInTheDocument();
    await answer(WRITTEN, "Keep");

    await user.click(tile());
    expect(name()).toHaveValue("Radio net");
    // Erased by hand, it is an empty agreement again and nothing is asked.
    await user.clear(name());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(tile());
    await user.type(name(), "Phone tree");
    await user.keyboard("{Escape}");
    await answer(WRITTEN, "Discard");
    await user.click(tile());
    expect(name()).toHaveValue("");
  });

  it.each(["Keep", "Discard"])(
    "loses no answer that changed while the question was open: %s",
    async (choice) => {
      openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
      await openCard("signal");
      await press("Core principle and scope");
      await replaceWords("Edited principle");
      await press("Done");
      await press("Close");
      await screen.findByRole("dialog", { name: CHANGED });

      // Such as a draft of the account that has just been read.
      const slack = communicationPresetFor("slack");
      act(() =>
        change((prev) => ({
          ...prev,
          selectedCommunicationMethodIds: ["signal", "slack"],
          communicationMethodDetailsById: {
            ...prev.communicationMethodDetailsById,
            slack,
          },
        })),
      );
      await answer(CHANGED, choice);
      await openCard("signal");
      if (choice === "Discard") {
        await press("Core principle and scope");
        await replaceWords("Edited principle");
        await press("Done");
      }
      await press("Save");
      expect(state.selectedCommunicationMethodIds).toEqual(["signal", "slack"]);
      expect(state.communicationMethodDetailsById).toMatchObject({
        signal: { corePrinciple: "Edited principle" },
        slack,
      });
    },
  );

  it("opens the card again with its words after a reload", async () => {
    const { unmount } = openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    await replaceWords("New principle");
    expect(within(dialog()).getByText("Draft saved")).toBeInTheDocument();
    unmount();

    openDeck(CommunicationMethodsScreen);
    expect(button("Core principle and scope")).toHaveAccessibleDescription(
      "Finished. New principle",
    );
    await press("Add to Rule");
    expect(state.communicationMethodDetailsById?.signal?.corePrinciple).toBe(
      "New principle",
    );
  });

  it.each([
    ["the agreement", "signal", () => cardOnDeck("signal")],
    [
      "the step, for one that only See all shows,",
      "loomio",
      () => screen.getByRole("main"),
    ],
  ])(
    "gives the focus to %s after a reload opened it",
    async (_, id, target) => {
      const { unmount } = openDeck(CommunicationMethodsScreen);
      await openCard(id);
      await press("Norms");
      await user.type(box(), "New norms");
      unmount();

      openDeck(CommunicationMethodsScreen);
      await press("Close");
      await answer(CHANGED, "Keep");
      expect(target()).toHaveFocus();
    },
  );
});

describe("the consensus level of a Rule opened again", () => {
  it.each([
    [
      "weighted-voting",
      "It passes with more than half of the weight cast, if holders of half of all weight take part, or a tenth when over a hundred members hold weight.",
      "It passes with at least three quarters of the weight cast, if holders of half of all weight take part, or a tenth when over a hundred members hold weight.",
    ],
    [
      "petition-and-referendum",
      "It passes with more than half of the votes cast, or",
      "It passes with at least three quarters of the votes cast, or",
    ],
  ])("moves one sentence of %s", async (id, library, saved) => {
    const steps = decisionApproachPresetFor(id).stepByStepInstructions.replace(
      library,
      saved,
    );
    const atThreeQuarters = (stepByStepInstructions: string) => {
      const result = buildPublishPayload({
        title: "Tern Street Tool Library",
        selectedDecisionApproachIds: [id],
        decisionApproachDetailsById: {
          [id]: {
            ...decisionApproachPresetFor(id),
            consensusLevel: 75,
            stepByStepInstructions,
          },
        },
      });
      if (result.ok === false) throw new Error(result.error);
      return copyOf(JSON.parse(JSON.stringify(result.document)));
    };
    const moveToEighty = async (draft: CreateFlowState) => {
      openDeck(DecisionApproachesScreen, draft);
      await openCard(id);
      await press("Consensus level");
      await replaceWords("80{Enter}");
      await press("Done");
      await press("Save");
      forgetStoredDraft();
      return state.decisionApproachDetailsById?.[id];
    };

    expect(await moveToEighty(atThreeQuarters(steps))).toMatchObject({
      consensusLevel: 80,
      stepByStepInstructions: steps.replace(
        saved,
        saved.replace("three quarters", "80 percent"),
      ),
    });

    const reworded = steps.replace(saved, `As a rule, ${saved}`);
    expect(await moveToEighty(atThreeQuarters(reworded))).toMatchObject({
      consensusLevel: 80,
      stepByStepInstructions: reworded,
    });
  });
});

describe("the consensus level of Lazy consensus", () => {
  const id = "lazy-consensus";
  const inRule = (level: { consensusLevel?: number }): CreateFlowState => {
    const { consensusLevel: _library, ...words } =
      decisionApproachPresetFor(id);
    return {
      selectedDecisionApproachIds: [id],
      decisionApproachDetailsById: { [id]: { ...words, ...level } },
    };
  };

  it.each<[string, CreateFlowState]>([
    ["before it is in the Rule", {}],
    ["with 0 stored", inRule({ consensusLevel: 0 })],
    ["with nothing stored", inRule({})],
    ["with 100 stored", inRule({ consensusLevel: 100 })],
  ])("opens at everyone %s, and that is no change", async (_name, draft) => {
    openDeck(DecisionApproachesScreen, draft);
    await openCard(id);
    expect(button("Consensus level")).toHaveAccessibleDescription(
      /Every active member\. Saying nothing counts as consent\./,
    );
    await press("Consensus level");
    expect(within(dialog()).getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      "No one objects, 12 of 12 yes or silent",
    );
    expect(box()).toHaveValue("100");
    expect(box()).toHaveAccessibleDescription(
      /^Enter a number from 51 to 100\./,
    );
    await press("Done");
    noButton("Save");
    expect(dialog()).not.toHaveTextContent("You changed this agreement.");
  });
});

describe("the scope of a conflict agreement", () => {
  it("comes back on the lines it was typed on", async () => {
    openDeck(ConflictManagementScreen, {
      selectedConflictManagementIds: ["conflict-ladder"],
    });
    await openCard("conflict-ladder");
    await press("Applicable scope");
    await replaceWords("Between members{Enter}Noise, late at night");
    await press("Done");
    await press("Save");
    expect(
      state.conflictManagementDetailsById?.["conflict-ladder"]
        ?.selectedApplicableScope,
    ).toEqual(["Between members", "Noise, late at night"]);

    await openCard("conflict-ladder");
    await press("Applicable scope");
    expect(box()).toHaveValue("Between members\nNoise, late at night");
  });
});

describe("a card's own sections and the ones a community added", () => {
  it("are one list on a library card, and a change keeps every one of them", async () => {
    const draft = copyOf(textOnlyRule);
    const id = "one-person-decides";
    openDeck(DecisionApproachesScreen, draft);
    await openCard(id);
    expect(rows()).toEqual([
      "Core principle",
      "Applicable scope",
      "Consensus level",
      "Step-by-step instructions",
      "Objections and deadlocks",
      "On an open day",
    ]);
    const added = draft.customMethodCardFieldBlocksById?.[id];
    expect(added).toHaveLength(1);
    const details = draft.decisionApproachDetailsById?.[id];

    await press("Applicable scope");
    expect(
      within(dialog())
        .getAllByRole("button", { pressed: true })
        .map((chip) => chip.textContent),
    ).toEqual([
      "Big decisions",
      "Changing this Rule",
      "Decisions that affect everyone",
    ]);
    await press("Done");

    await press("On an open day");
    expect(
      within(dialog()).getByRole("textbox", { name: "Name this section" }),
    ).toHaveValue("On an open day");
    const text = within(dialog()).getByRole("textbox", {
      name: "What does your community do?",
    });
    expect(text).toHaveValue(
      "The shed keeper decides.\n\nThey write it down afterwards.",
    );
    await user.clear(text);
    await user.type(text, "The shed keeper on the day.");
    await press("Done");
    await press("Save");

    expect(state.customMethodCardFieldBlocksById?.[id]).toEqual([
      { ...added?.[0], placeholderText: "The shed keeper on the day." },
    ]);
    expect(state.decisionApproachDetailsById?.[id]).toMatchObject({
      corePrinciple: details?.corePrinciple,
      stepByStepInstructions: details?.stepByStepInstructions,
      objectionsDeadlocks: details?.objectionsDeadlocks,
      selectedApplicableScope: details?.selectedApplicableScope,
    });
  });

  it("are all shown on a community card and kept when its summary changes", async () => {
    // Its conflict cards both have library names, so one is renamed to a community's.
    const draft = copyOf(
      JSON.parse(
        JSON.stringify(useCases.foodNotBombs.document).replace(
          '"title":"Hearing panel"',
          '"title":"Neighbor panel"',
        ),
      ),
    );
    const id = "custom-neighbor-panel";
    const details = draft.conflictManagementDetailsById?.[id];
    openDeck(ConflictManagementScreen, draft);
    await openCard(id);
    expect(rows()).toEqual([
      "Core principle",
      "Applicable scope",
      "How it works",
      "Protections and fallbacks",
    ]);
    for (const title of rows()) {
      expect(button(title!)).toHaveAccessibleDescription(
        /^(Finished|Has words you have not opened yet)\. /,
      );
    }
    await press("Edit name and summary");
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Summary" }),
      " Ask first.",
    );
    await press("Done");
    await press("Save");
    expect(details?.corePrinciple).toBeTruthy();
    expect(state.conflictManagementDetailsById?.[id]).toEqual(details);
    expect(state.customMethodCardMetaById?.[id]?.supportText).toMatch(
      /Ask first\.$/,
    );
  });
});

describe("adding a section", () => {
  async function addSection(kind: string, name: string) {
    await press("Add your own section");
    await press(kind);
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Name this section" }),
      name,
    );
  }

  it("holds text, choices or a percentage and is saved with the card", async () => {
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");

    await addSection("Text", "Lost phones");
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
      "Tell a keeper the same day.",
    );
    await press("Done");
    expect(button("Lost phones")).toHaveFocus();

    await addSection("Choices", "Who can add people");
    for (const choice of ["Keepers", "Drivers"]) {
      await press(wizard.fieldModals.badges.addOptionLabel);
      await user.keyboard(`${choice}{Enter}`);
    }
    expect(
      within(dialog()).getByRole("heading", { name: "Choices" }),
    ).toBeInTheDocument();
    const choices = within(dialog()).getByRole("group", {
      name: "Which choices do people have?",
    });
    expect(choices).toHaveAccessibleDescription(
      "Selected choices go in your Rule. Tap one to leave it out.",
    );
    // Off and on again keeps its place, off leaves it out.
    for (const choice of ["Keepers", "Keepers", "Drivers"]) {
      await press(choice);
    }
    expect(button("Keepers")).toHaveAttribute("aria-pressed", "true");
    expect(button("Drivers")).toHaveAttribute("aria-pressed", "false");
    await press("Done");
    await press("Who can add people");
    expect(
      within(dialog()).queryByRole("button", { name: "Drivers" }),
    ).not.toBeInTheDocument();
    await press("Done");

    await addSection("Percentage", "How many answer");
    await press("Done");
    expect(button("How many answer")).toHaveAccessibleDescription(
      "Finished. 50%",
    );

    await press("Save");
    expect(state.customMethodCardFieldBlocksById?.signal).toEqual([
      expect.objectContaining({
        kind: "text",
        blockTitle: "Lost phones",
        placeholderText: "Tell a keeper the same day.",
      }),
      expect.objectContaining({
        kind: "badges",
        blockTitle: "Who can add people",
        options: ["Keepers"],
      }),
      expect.objectContaining({
        kind: "proportion",
        blockTitle: "How many answer",
        defaultPercent: 50,
      }),
    ]);
  });

  it("stays out of the Rule while its agreement is only kept", async () => {
    const inRule = () => {
      const made = buildPublishPayload({ ...state, title: "Tern Street" });
      return made.ok ? made.document.customMethodCardFieldBlocksById : null;
    };
    openDeck(CommunicationMethodsScreen);
    const tile = () =>
      screen.getByRole("button", { name: /^Write your own agreement/ });
    await user.click(tile());
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Name this agreement" }),
      "Radio net",
    );
    await addSection("Text", "Channel");
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
      "Channel nine.",
    );
    await press("Done");
    await user.keyboard("{Escape}");
    await answer(WRITTEN, "Keep");
    expect(inRule()).toBeUndefined();

    await user.click(tile());
    await press("Add to Rule");
    expect(Object.values(inRule() ?? {}).flat()).toContainEqual(
      expect.objectContaining({ placeholderText: "Channel nine." }),
    );
  });

  it("moves and removes a section and drops one left blank", async () => {
    openDeck(CommunicationMethodsScreen, {
      ...SAVED_SIGNAL,
      customMethodCardFieldBlocksById: {
        signal: [
          { kind: "text", id: "a", blockTitle: "First", placeholderText: "1" },
          { kind: "text", id: "b", blockTitle: "Second", placeholderText: "2" },
        ],
      },
    });
    await openCard("signal");
    await press("Add your own section");
    await press("Text");
    await press("Done");
    expect(rows().slice(3)).toEqual(["First", "Second"]);
    expect(button("Add your own section")).toHaveFocus();

    await press("Second");
    await press("Move Second up");
    expect(
      within(dialog()).getByText("Second is now 1 of 2."),
    ).toBeInTheDocument();
    await press("Done");
    expect(rows().slice(3)).toEqual(["Second", "First"]);

    await press("First");
    await press("Remove");
    await press("Save");
    expect(
      state.customMethodCardFieldBlocksById?.signal?.map(({ id }) => id),
    ).toEqual(["b"]);
  });

  it("waits with Save until its file has arrived", async () => {
    let arrive: (
      _result: uploadToServer.UploadToServerResult,
    ) => void = () => {};
    vi.mocked(uploadToServer.uploadCreateFlowFile).mockReturnValueOnce(
      new Promise((resolve) => {
        arrive = resolve;
      }),
    );
    openDeck(CommunicationMethodsScreen, SAVED_SIGNAL);
    await openCard("signal");
    await press("Add your own section");
    await press("File");
    await user.upload(
      within(dialog()).getByLabelText(
        wizard.fieldModals.upload.uploadFileInputAriaLabel,
      ),
      new File(["%PDF-1.4"], "map.pdf", { type: "application/pdf" }),
    );
    await press("Done");
    expect(button("File")).toHaveAccessibleDescription(/Uploading…/);
    expect(button("Save")).toBeDisabled();

    arrive({
      url: "/api/uploads/map",
      id: "map",
      mimeType: "application/pdf",
      byteLength: 8,
    });
    await waitFor(() => expect(button("Save")).toBeEnabled());
    await press("Save");
    expect(state.customMethodCardFieldBlocksById?.signal).toEqual([
      expect.objectContaining({
        kind: "upload",
        fileName: "map.pdf",
        assetUrl: "/api/uploads/map",
      }),
    ]);
  });
});

describe("another way to do this", () => {
  const SETUP: CreateFlowState = {
    selectedOrganizationTypeIds: ["workersCoop"],
    selectedScaleIds: ["regional"],
    selectedCommunitySizeIds: ["sixteenToFifty"],
    selectedMaturityIds: ["established"],
  };

  it("is offered in the opened agreement, and the card on the deck is one button", async () => {
    openDeck(CommunicationMethodsScreen, SETUP);
    expect(screen.queryByText(/Another way to do this/)).toBeNull();
    expect(cardOnDeck("signal").querySelector("a, button")).toBeNull();

    await openCard("signal");
    const line = within(dialog()).getByText(/^Another way to do this/);
    expect(line).toHaveTextContent(/^Another way to do this Slack$/);
    await user.click(within(line).getByRole("button", { name: "Slack" }));
    expect(
      await screen.findByRole("dialog", { name: "Slack" }),
    ).toBeInTheDocument();
  });
});

describe("an agreement of the community's own", () => {
  it("is written as a name and a text and opens again with both", async () => {
    openDeck(CommunicationMethodsScreen);
    await user.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );
    expect(
      within(dialog()).getByRole("heading", { name: "Your own agreement" }),
    ).toBeInTheDocument();
    expect(button("Add to Rule")).toBeDisabled();
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Name this agreement" }),
      "Radio net",
    );
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
      "Channel 5 at 7 pm.",
    );
    await press("Add to Rule");

    const [id] = state.selectedCommunicationMethodIds ?? [];
    expect(state.customMethodCardMetaById?.[id!]).toEqual({
      label: "Radio net",
      supportText: "",
    });
    expect(state.customMethodCardFieldBlocksById?.[id!]).toEqual([
      expect.objectContaining({
        kind: "text",
        placeholderText: "Channel 5 at 7 pm.",
      }),
    ]);

    await openCard(id!);
    expect(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
    ).toHaveValue("Channel 5 at 7 pm.");
    expect(button("Deselect")).toBeInTheDocument();
  });

  it("comes back with its unsaved words after Deselect and Undo, and not without Undo", async () => {
    openDeck(CommunicationMethodsScreen, {
      selectedCommunicationMethodIds: [OWN_CARD],
      customMethodCardMetaById: {
        [OWN_CARD]: { label: "My policy", supportText: "" },
      },
    });
    const text = () =>
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      });
    await openCard(OWN_CARD);
    await user.type(text(), "We ask first.");
    await press("Deselect");
    expect(cardOnDeck(OWN_CARD)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(state.customMethodCardFieldBlocksById?.[OWN_CARD]).toBeUndefined();
    await openCard(OWN_CARD);
    expect(text()).toHaveValue("We ask first.");

    await press("Deselect");
    await user.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );
    expect(text()).toHaveValue("");
    expect(
      within(dialog()).getByRole("textbox", { name: "Name this agreement" }),
    ).toHaveValue("");
  });

  it("can be written when all it had was a name", async () => {
    openDeck(CommunicationMethodsScreen, {
      selectedCommunicationMethodIds: [OWN_CARD],
      customMethodCardMetaById: {
        [OWN_CARD]: { label: "My policy", supportText: "Desc" },
      },
    });
    await openCard(OWN_CARD);
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
      "We ask first.",
    );
    await press("Save");
    expect(state.customMethodCardFieldBlocksById?.[OWN_CARD]).toEqual([
      expect.objectContaining({ placeholderText: "We ask first." }),
    ]);
  });

  it("keeps its title and shows its sections before the summary and the way to add one", async () => {
    openDeck(CommunicationMethodsScreen);
    await user.click(
      screen.getByRole("button", { name: /^Write your own agreement/ }),
    );
    const name = within(dialog()).getByRole("textbox", {
      name: "Name this agreement",
    });
    expect(name).toHaveAttribute("placeholder", "A few words");
    await user.type(name, "Radio net");
    expect(within(dialog()).getByText("Draft saved")).toBeInTheDocument();

    await press("Add your own section");
    await user.click(within(dialog()).getByRole("button", { name: "Text" }));
    expect(
      within(dialog()).getByText("Radio net", { selector: "p" }),
    ).toBeInTheDocument();
    expect(button("Back to Radio net")).toBeInTheDocument();
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does your community do?",
      }),
      "Any member",
    );
    await press("Done");

    const names = within(dialog())
      .getAllByRole("button")
      .map((one) => one.getAttribute("aria-label") ?? one.textContent);
    const at = (label: string) => names.indexOf(label);
    expect(at("Text")).toBeGreaterThan(-1);
    expect(at("Add a summary line")).toBe(at("Text") + 1);
    expect(at("Add your own section")).toBe(at("Text") + 2);
    expect(button("Text")).toHaveAccessibleDescription("Finished. Any member");
    expect(
      button("Text").querySelector('[data-mark="finished"]'),
    ).toBeInTheDocument();
    expect(button("Add a summary line").querySelector("svg")).not.toBeNull();

    await press("Add to Rule");
    await openCard(state.selectedCommunicationMethodIds![0]!);
    expect(
      within(dialog()).getByRole("heading", { name: "Your own agreement" }),
    ).toBeInTheDocument();
  });
});

describe("Done in a section", () => {
  const isFilled = (label: string) =>
    button(label).classList.contains(
      "bg-[var(--color-surface-invert-primary)]",
    );

  it("is the filled button only where no other stands beside it", async () => {
    openDeck(CommunicationMethodsScreen);
    await openCard("signal");
    await press("Core principle and scope");
    expect(isFilled("Next section")).toBe(true);
    expect(isFilled("Done")).toBe(false);
    await press("Next section");
    await press("Next section");
    expect(
      within(dialog()).queryByRole("button", { name: "Next section" }),
    ).not.toBeInTheDocument();
    expect(isFilled("Done")).toBe(true);
    await press("Done");

    await press("Edit name and summary");
    expect(isFilled("Done")).toBe(true);
    await press("Done");

    await press("Add your own section");
    expect(
      within(dialog()).queryByRole("button", { name: "Done" }),
    ).not.toBeInTheDocument();
    await user.click(within(dialog()).getByRole("button", { name: "Text" }));
    expect(isFilled("Done")).toBe(true);
  });
});
