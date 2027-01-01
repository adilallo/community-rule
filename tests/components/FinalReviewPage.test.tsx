import { useEffect, useLayoutEffect } from "react";
import { afterEach, describe, it, expect } from "vitest";
import { fireEvent, within } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
  dispatchBeforeUnload,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { CreateFlowToastProvider } from "../../app/(app)/create/context/CreateFlowToastContext";
import { clearCoreValueDetailsLocalStorage } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { decisionApproachPresetFor } from "../../lib/create/finalReviewChipPresets";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import earlier from "../fixtures/earlierLibraryWords.json";
import { PREVIEW_SURFACE_TINTS } from "../../lib/create/previewSurfaceColor";

// An agreement left open with changes opens again on the next visit.
afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

function catalogChipName(label: string) {
  return new RegExp(`^${label}(, missing (words|signals))?$`);
}

function openSection(name: string) {
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name }),
  );
}

/** Types in the first section of Signal and leaves that section open. */
function typePrinciple(value: string) {
  openSection("Core principle and scope");
  fireEvent.change(
    screen.getByRole("textbox", { name: "What does this cover and why?" }),
    { target: { value } },
  );
}

async function confirmDiscardCustomizeEdits() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Discard" }),
  );
}

/**
 * Mounts the screen with a Customize-style preset selection and exposes the
 * latest `state` to the test via `onState`. Used by the edit-modal save
 * semantics suite below to assert what the user's edits actually persist
 * (or don't, on close).
 */
function FinalReviewWithStateProbe({
  onState,
  initial,
}: {
  onState: (_state: CreateFlowState) => void;
  initial: CreateFlowState;
}) {
  const { state, replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(initial);
  }, [replaceState, initial]);
  useEffect(() => {
    onState(state);
  }, [state, onState]);
  return <FinalReviewScreen />;
}

const FALLBACK_CARD_TITLE = "Your community";

function FinalReviewWithFlowState({
  title,
  communityContext,
}: {
  title: string;
  communityContext?: string;
}) {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState({
      title,
      ...(communityContext !== undefined ? { communityContext } : {}),
    });
  }, [replaceState, title, communityContext]);
  return <FinalReviewScreen />;
}

describe("FinalReviewScreen", () => {
  it("renders without crashing", () => {
    render(<FinalReviewScreen />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders lockup title", () => {
    render(<FinalReviewScreen />);
    expect(
      screen.getByRole("heading", {
        name: "Review your Rule",
      }),
    ).toBeInTheDocument();
  });

  it("renders lockup description", () => {
    render(<FinalReviewScreen />);
    expect(
      screen.getByText("Open a value or agreement to read it in full or change its words."),
    ).toBeInTheDocument();
  });

  it.each([
    ["default", "/create/read?reviewReturn=final-review"],
    ["editPublished", "/create/read?reviewReturn=edit-rule"],
  ] as const)("links to the whole Rule: %s", (variant, href) => {
    render(<FinalReviewScreen variant={variant} />);
    expect(
      screen.getByRole("link", { name: "Read the whole Rule" }),
    ).toHaveAttribute("href", href);
  });

  it("renders Rule with fallback title when context has no name", () => {
    render(<FinalReviewScreen />);
    expect(screen.getByText(FALLBACK_CARD_TITLE)).toBeInTheDocument();
  });

  it("does not use summary as the card body when community context is empty", () => {
    function TitleAndSummaryHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Oak Park Commons",
          summary:
            "Leftover template or one-line summary — must not appear as the Rule description.",
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<TitleAndSummaryHarness />);
    expect(
      screen.queryByText(/Leftover template or one-line summary/i),
    ).not.toBeInTheDocument();
  });

  it("renders Rule title from create flow state", async () => {
    render(
      <FinalReviewWithFlowState
        title="Oak Park Commons"
        communityContext="Local mutual aid."
      />,
    );
    await waitFor(() => {
      expect(screen.getByText("Oak Park Commons")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Local mutual aid\./i),
    ).toBeInTheDocument();
  });

  it("places the group description under the category rows", async () => {
    render(
      <FinalReviewWithFlowState
        title="Oak Park Commons"
        communityContext="Local mutual aid."
      />,
    );
    const description = await screen.findByText(/Local mutual aid\./i);
    expect(
      screen.getByText("Values").compareDocumentPosition(description) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    expect(description.parentElement).toHaveClass("border-t");
  });

  it("uses one of the eight tints when no logo is uploaded", async () => {
    render(
      <FinalReviewWithFlowState
        title="Oak Park Commons"
        communityContext="Local mutual aid."
      />,
    );
    await waitFor(() => {
      const card = screen.getByRole("article");
      const tints = PREVIEW_SURFACE_TINTS.map((tint) => {
        const probe = document.createElement("span");
        probe.style.backgroundColor = tint;
        return probe.style.backgroundColor;
      });
      expect(tints).toContain(card.style.backgroundColor);
    });
  });

  it("renders Rule as an article without a governance-pattern button name", () => {
    render(<FinalReviewScreen />);
    expect(screen.getByRole("article")).toHaveTextContent(FALLBACK_CARD_TITLE);
    expect(
      screen.queryByRole("button", {
        name: /Learn more about .+ governance pattern/,
      }),
    ).not.toBeInTheDocument();
  });

  it("renders expanded Rule with category labels", () => {
    render(<FinalReviewScreen />);
    expect(screen.getByText("Values")).toBeInTheDocument();
    expect(screen.getByText("Communication")).toBeInTheDocument();
    expect(screen.getByText("Membership")).toBeInTheDocument();
    expect(screen.getByText("Decision-making")).toBeInTheDocument();
    expect(screen.getByText("Conflict management")).toBeInTheDocument();
  });

  it("shows add chips and flags when no cards or values are picked", () => {
    render(<FinalReviewScreen />);
    expect(
      screen.getByText("No values yet. You can add them any time."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("No agreement yet. Add one to finish."),
    ).toHaveLength(4);
    expect(
      screen.getByRole("button", { name: "Add a value" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Add value")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Add a .+ agreement/ })).toHaveLength(
      4,
    );
    expect(screen.queryByText("Consciousness")).not.toBeInTheDocument();
  });
});

/**
 * Seeds a Customize-from-template style state (method ids + core-value
 * snapshot) and asserts the final-review Rule renders the resolved
 * labels — the fix for "preselected chips don't register on final review".
 */
function FinalReviewWithCustomizeSelections() {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState({
      title: "Oak Park Commons",
      selectedCoreValueIds: ["1"],
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
        { id: "2", label: "Accountability", state: "unselected" },
      ],
      selectedCommunicationMethodIds: ["signal"],
      selectedMembershipMethodIds: ["open-admission"],
      selectedDecisionApproachIds: ["lazy-consensus"],
      selectedConflictManagementIds: ["conflict-ladder"],
    });
  }, [replaceState]);
  return <FinalReviewScreen />;
}

describe("FinalReviewScreen — prefilled selections", () => {
  it("renders chips resolved from selection ids, not demo fallbacks", async () => {
    render(<FinalReviewWithCustomizeSelections />);
    await waitFor(() => {
      expect(screen.getByText("Accessibility")).toBeInTheDocument();
    });
    expect(screen.getByText("Signal")).toBeInTheDocument();
    expect(screen.getByText("Open admission")).toBeInTheDocument();
    expect(screen.getByText("Lazy consensus")).toBeInTheDocument();
    expect(screen.getByText("Conflict ladder")).toBeInTheDocument();

    expect(screen.queryByText("Consciousness")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Signal, missing words" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Fill in the empty sections before you finish"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /These are still empty: Accessibility, Signal, Open admission/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Select Signal" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add a value" }),
    ).toBeInTheDocument();
  });

  it("names the parts no agreement covers only in a row that has agreements", async () => {
    render(<FinalReviewWithCustomizeSelections />);
    expect(
      (await screen.findAllByText(/^No\sagreement\syet\sfor\s/)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText("No agreement yet. Add one to finish."),
    ).not.toBeInTheDocument();
  });

  it("names a value with meaning and no signals for missing signals", async () => {
    function ReviewWithMeaningNoSignals() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Oak Park Commons",
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
          coreValueDetailsByChipId: {
            "1": { meaning: "We make room.", signals: "" },
          },
          selectedCommunicationMethodIds: ["signal"],
          communicationMethodDetailsById: {
            signal: {
              corePrinciple: "a",
              logisticsAdmin: "b",
              codeOfConduct: "c",
            },
          },
          selectedMembershipMethodIds: ["open-admission"],
          membershipMethodDetailsById: {
            "open-admission": {
              eligibility: "a",
              joiningProcess: "b",
              expectations: "c",
            },
          },
          selectedDecisionApproachIds: ["lazy-consensus"],
          decisionApproachDetailsById: {
            "lazy-consensus": {
              corePrinciple: "a",
              applicableScope: [],
              selectedApplicableScope: [],
              stepByStepInstructions: "b",
              objectionsDeadlocks: "c",
            },
          },
          selectedConflictManagementIds: ["conflict-ladder"],
          conflictManagementDetailsById: {
            "conflict-ladder": {
              corePrinciple: "a",
              applicableScope: [],
              selectedApplicableScope: [],
              processProtocol: "b",
              restorationFallbacks: "c",
            },
          },
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<ReviewWithMeaningNoSignals />);
    expect(
      await screen.findByRole("button", {
        name: "Accessibility, missing signals",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "You have not said what breaking this value looks like. Add it so members can tell when it happens.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Accessibility, missing words",
      }),
    ).not.toBeInTheDocument();
  });

  it("warns when binding arbitration sits next to a join that records no yes", async () => {
    function ReviewWithOpenJoinAndArbitration() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Oak Park Commons",
          selectedMembershipMethodIds: ["open-admission"],
          selectedConflictManagementIds: ["binding-arbitration"],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }

    render(<ReviewWithOpenJoinAndArbitration />);
    expect(
      await screen.findByText(/Each member has to agree to binding arbitration themselves/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Each member still has to agree separately before binding arbitration applies/,
      ),
    ).toBeInTheDocument();
  });
});

describe("FinalReviewScreen — chip detail modal", () => {
  it("opens the chip modal when a chip is clicked, matching the preset copy", async () => {
    render(<FinalReviewWithCustomizeSelections />);

    const signalChip = await screen.findByRole("button", { name: catalogChipName("Signal") });
    fireEvent.click(signalChip);

    // Modal subtitle is the `supportText` from communication.json for the
    // "signal" method — proves the chip click resolved the correct preset
    // and reused the TemplateChipDetailModal's by-label lookup.
    await waitFor(() => {
      expect(
        screen.getByText(
          /encrypted Signal groups/i,
        ),
      ).toBeInTheDocument();
    });
    // Core-principle section heading is shared copy from the same messages
    // file; assert it renders to confirm the modal body hydrated.
    expect(
      screen.getAllByText(/core principle/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("keeps catalog section editors when a title override exists and there are no custom fields", async () => {
    render(
      <FinalReviewWithStateProbe
        onState={() => {
          /* noop */
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: ["video-meetings"],
          customMethodCardMetaById: {
            "video-meetings": {
              label: "Video Meetings",
              supportText:
                "Synchronous video calls for remote face-to-face interaction.",
            },
          },
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Video Meetings") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryAllByRole("textbox")).toHaveLength(0);
    expect(
      within(dialog).queryByText("No sections yet."),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Core principle and scope" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "How it works" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Norms" }),
    ).toBeInTheDocument();
  });

  it("gives an agreement no options menu", async () => {
    render(<FinalReviewWithCustomizeSelections />);
    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Edit name and summary" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: /options/i }),
    ).not.toBeInTheDocument();
  });

  it("values chip modal kebab offers Customize and Make a copy under the cap", async () => {
    function CoreValuesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<CoreValuesHarness />);
    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /options/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: /^make a copy$/i }),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("menuitem", { name: /^customize$/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: /^remove$/i }),
    ).not.toBeInTheDocument();
  });

  it("offers Make a copy with five values picked and hides it at six", async () => {
    function CoreValuesHarness({ count }: { count: number }) {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        const ids = Array.from({ length: count }, (_, i) => String(i + 1));
        replaceState({
          selectedCoreValueIds: ids,
          coreValuesChipsSnapshot: ids.map((id, i) => ({
            id,
            label: `Value ${i + 1}`,
            state: "selected" as const,
          })),
        });
      }, [count, replaceState]);
      return <FinalReviewScreen />;
    }

    const { unmount } = render(<CoreValuesHarness count={5} />);
    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Value 1") }),
    );
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /options/i,
      }),
    );
    expect(
      await screen.findByRole("menuitem", { name: /^make a copy$/i }),
    ).toBeInTheDocument();
    unmount();

    render(<CoreValuesHarness count={6} />);
    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Value 1") }),
    );
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /options/i,
      }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: /^customize$/i }),
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("menuitem", { name: /^make a copy$/i }),
    ).not.toBeInTheDocument();
  });

  it("keeps the changed words of a value on Keep, and writes them in the Rule on Save", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCoreValueIds: ["trust"],
          coreValuesChipsSnapshot: [
            { id: "trust", label: "Trust", state: "selected" },
          ],
          coreValueDetailsByChipId: {
            trust: { meaning: "We rely on each other", signals: "" },
          },
        }}
      />,
    );
    const open = async () => {
      fireEvent.click(
        await screen.findByRole("button", { name: catalogChipName("Trust") }),
      );
      return screen.findByRole("dialog");
    };
    const storedMeaning = () =>
      latest.coreValueDetailsByChipId?.trust?.meaning;

    const dialog = await open();
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: "What does this value mean to your community?",
      }),
    );
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "We say what we will do" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(await screen.findByRole("button", { name: "Keep" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(storedMeaning()).toBe("We rely on each other");

    const again = await open();
    expect(again).toHaveTextContent("We say what we will do");
    fireEvent.click(within(again).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(storedMeaning()).toBe("We say what we will do");
    });
  });

  it("adds a copy of a fifth value to the remaining slot only with Add to Rule", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          selectedCoreValueIds: ["1", "2", "3", "4", "5"],
          coreValuesChipsSnapshot: ["1", "2", "3", "4", "5"].map((id, i) => ({
            id,
            label: `Value ${i + 1}`,
            state: "selected" as const,
          })),
        }}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Value 1") }),
    );
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /options/i,
      }),
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /^make a copy$/i }),
    );
    const add = await screen.findByRole("button", { name: "Add to Rule" });
    expect(latest.selectedCoreValueIds).toHaveLength(5);
    fireEvent.click(add);
    await waitFor(() => {
      expect(latest.selectedCoreValueIds).toHaveLength(6);
    });
    expect(latest.coreValuesChipsSnapshot?.map((row) => row.label)).toContain(
      "Value 1 (copy)",
    );
  });

  it.each(["adaptability", "a-copied-value"])(
    "tells the library's earlier meaning from the community's words, saved under %s",
    async (id) => {
      const meaning = earlier.valueMeanings.adaptability;
      const view = render(
        <FinalReviewWithStateProbe
          onState={() => {}}
          initial={{
            selectedCoreValueIds: [id],
            coreValuesChipsSnapshot: [
              { id, label: "Adaptability", state: "selected" },
            ],
            coreValueDetailsByChipId: { [id]: { meaning, signals: "" } },
          }}
        />,
      );
      try {
        fireEvent.click(
          await screen.findByRole("button", {
            name: catalogChipName("Adaptability"),
          }),
        );
        const dialog = await screen.findByRole("dialog");
        fireEvent.click(
          within(dialog).getByRole("button", {
            name: "What does this value mean to your community?",
          }),
        );
        const field = within(dialog).getByRole("textbox");
        expect(field).toHaveValue(meaning);
        expect(field).toHaveAccessibleDescription(/^A first draft\./);
        fireEvent.change(field, {
          target: {
            value: meaning.replace("our word", "our weekly meeting"),
          },
        });
        expect(field).toHaveAccessibleDescription(
          /^These are your community’s words\./,
        );
      } finally {
        view.unmount();
        clearCoreValueDetailsLocalStorage();
      }
    },
  );

  it("saves in-modal edits to extra value field blocks", async () => {
    let latest: CreateFlowState = {};
    let view: ReturnType<typeof render> | undefined;
    try {
      view = render(
        <FinalReviewWithStateProbe
          onState={(s) => {
            latest = s;
          }}
          initial={{
            selectedCoreValueIds: ["1"],
            coreValuesChipsSnapshot: [
              { id: "1", label: "Accessibility", state: "selected" },
            ],
            coreValueDetailsByChipId: {
              "1": {
                meaning: "Everyone can participate.",
                signals: "Captions and ramps.",
              },
            },
            customMethodCardFieldBlocksById: {
              "1": [
                {
                  kind: "text",
                  id: "extra-note",
                  blockTitle: "House note",
                  placeholderText: "Be kind.",
                },
                {
                  kind: "text",
                  id: "facet-meaning",
                  blockTitle: "What this value means",
                  placeholderText: "Everyone can participate.",
                },
                {
                  kind: "text",
                  id: "facet-signals",
                  blockTitle: "Signals",
                  placeholderText: "Captions and ramps.",
                },
              ],
            },
          }}
        />,
      );

      fireEvent.click(
        await screen.findByRole("button", {
          name: catalogChipName("Accessibility"),
        }),
      );
      const dialog = await screen.findByRole("dialog");
      fireEvent.change(
        within(dialog).getByRole("textbox", { name: "House note" }),
        { target: { value: "Leave the ramp clear." } },
      );
      const save = within(dialog).getByRole("button", { name: "Save" });
      await waitFor(() => {
        expect(save).toBeEnabled();
      });
      fireEvent.click(save);

      await waitFor(() => {
        expect(
          latest.customMethodCardFieldBlocksById?.["1"]?.map(
            (block) => block.id,
          ),
        ).toEqual(["extra-note", "facet-meaning", "facet-signals"]);
      });
      const extra = latest.customMethodCardFieldBlocksById?.["1"]?.find(
        (block) => block.id === "extra-note",
      );
      expect(extra?.kind === "text" ? extra.placeholderText : "").toBe(
        "Leave the ramp clear.",
      );
    } finally {
      view?.unmount();
      clearCoreValueDetailsLocalStorage();
    }
  });

  it("values Customize starts on the policy name step", async () => {
    function CoreValuesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<CoreValuesHarness />);
    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /options/i }),
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: /^customize$/i }),
    );
    expect(
      await screen.findByRole("textbox", { name: "What do you call this value?" }),
    ).toHaveValue("Accessibility");
    expect(screen.queryByText("Your value’s sections")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("textbox", { name: "How do you want to describe this value?" })).toHaveValue("");
  });

  it("opens an agreement as the deck's list of sections, with Cancel until one changes", async () => {
    render(<FinalReviewWithCustomizeSelections />);

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).queryAllByRole("textbox")).toHaveLength(0);
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(
      within(dialog).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();

    openSection("Core principle and scope");
    const principleField = screen.getByRole("textbox", {
      name: "What does this cover and why?",
    });
    expect(principleField).toBeEnabled();
    expect(principleField).toHaveValue("");

    fireEvent.change(principleField, { target: { value: "Edited principle" } });
    openSection("Done");
    const row = screen.getByRole("button", {
      name: "Core principle and scope",
    });
    expect(row).toHaveAccessibleDescription("Finished. Edited principle");
    expect(row).toHaveFocus();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Cancel" }),
    ).not.toBeInTheDocument();
  });

  it("opens a core-values chip with the matching preset meaning/signals", async () => {
    function CoreValuesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<CoreValuesHarness />);

    const chip = await screen.findByRole("button", { name: catalogChipName("Accessibility") });
    fireEvent.click(chip);

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: /what does this value mean to your community\?/i,
        }),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /signals of violation/i }),
    ).toBeInTheDocument();
  });

  it("starts a values meaning step empty and Generate draft inserts catalog copy", async () => {
    function CoreValuesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<CoreValuesHarness />);

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: /what does this value mean to your community\?/i,
      }),
    );
    const field = within(dialog).getByRole("textbox") as HTMLTextAreaElement;
    expect(field.value).toBe("");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Generate draft" }),
    );
    expect(field.value).toMatch(/usable by everyone/i);
  });

  it("opens a values chip with Deselect and Cancel", async () => {
    // Plain custom-rule path: snapshot is set, sections is not.
    function CoreValuesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<CoreValuesHarness />);

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toBeInTheDocument();
    expect(within(dialog).getAllByRole("button", { name: "Close" })).toHaveLength(
      1,
    );
  });

  it("opens a values chip for editing (use-without-changes seeded snapshot)", async () => {
    // Mirrors the post-fix payload from `handleUseTemplateWithoutChanges`:
    // template Values section is stripped from `sections`, snapshot +
    // selected ids are seeded so the chip carries an `overrideKey`.
    function UseWithoutChangesHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Oak Park Commons",
          // Values section deliberately absent — apply handler scrubs it.
          sections: [
            {
              categoryName: "Communication",
              entries: [{ title: "Signal", body: "…" }],
            },
          ],
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<UseWithoutChangesHarness />);

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
  });

  it("closes a values chip without discard when nothing changed", async () => {
    render(
      <FinalReviewWithStateProbe
        onState={() => {
          /* noop */
        }}
        initial={{
          selectedCoreValueIds: ["1"],
          coreValuesChipsSnapshot: [
            { id: "1", label: "Accessibility", state: "selected" },
          ],
          coreValueDetailsByChipId: {
            "1": {
              meaning: "Everyone can participate.",
              signals: "Captions and ramps.",
            },
          },
          customMethodCardFieldBlocksById: {
            "1": [
              {
                kind: "text",
                id: "facet-meaning",
                blockTitle: "What this value means",
                placeholderText: "Everyone can participate.",
              },
              {
                kind: "text",
                id: "facet-signals",
                blockTitle: "Signals",
                placeholderText: "Captions and ramps.",
              },
            ],
          },
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Accessibility") }),
    );
    const valuesDialog = await screen.findByRole("dialog");
    expect(within(valuesDialog).getAllByRole("textbox").length).toBeGreaterThan(
      0,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Keep" }),
    ).not.toBeInTheDocument();
  });

  it("closes a method chip without discard when nothing changed", async () => {
    render(
      <FinalReviewWithStateProbe
        onState={() => {
          /* noop */
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const methodDialog = await screen.findByRole("dialog");
    expect(
      within(methodDialog).getByRole("button", { name: "Core principle and scope" }),
    ).toBeInTheDocument();
    expect(within(methodDialog).queryAllByRole("textbox")).toHaveLength(0);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Keep" }),
    ).not.toBeInTheDocument();
  });

  it("closes the chip edit modal when the close control is pressed", async () => {
    render(
      <FinalReviewWithStateProbe
        onState={() => {}}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Back" }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByLabelText("Close"));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("deselects a method chip from the footer Remove", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Deselect" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(latest.selectedCommunicationMethodIds ?? []).not.toContain("signal");
  });

  it("puts a deselected agreement back with its words", async () => {
    let latest: CreateFlowState = {};
    const details = {
      signal: {
        corePrinciple: "We talk in the open.",
        logisticsAdmin: "",
        codeOfConduct: "",
      },
    };
    render(
      <CreateFlowToastProvider>
        <FinalReviewWithStateProbe
          onState={(s) => {
            latest = s;
          }}
          initial={{
            title: "Oak Park Commons",
            selectedCommunicationMethodIds: ["signal", "video-meetings"],
            communicationMethodDetailsById: details,
          }}
        />
      </CreateFlowToastProvider>,
    );

    const chip = await screen.findByRole("button", { name: "Signal" });
    chip.focus();
    fireEvent.click(chip);
    openSection("Deselect");
    expect(latest.selectedCommunicationMethodIds).toEqual(["video-meetings"]);
    expect(
      screen.getByText("Signal was removed from your Rule."),
    ).toBeInTheDocument();
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toHaveFocus();

    fireEvent.click(undo);
    expect(latest.selectedCommunicationMethodIds).toEqual([
      "signal",
      "video-meetings",
    ]);
    expect(latest.communicationMethodDetailsById).toEqual(details);
    expect(screen.getByRole("button", { name: "Signal" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Signal" })).toHaveClass(
      "motion-fade",
    );
    expect(
      screen.queryByRole("button", { name: "Undo" }),
    ).not.toBeInTheDocument();
  });

  it("puts a deselected agreement back with words that were not saved yet", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Signal") }),
    );
    typePrinciple("Edited principle");
    openSection("Done");
    openSection("Deselect");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(latest.selectedCommunicationMethodIds).toEqual(["signal"]);
    expect(latest.communicationMethodDetailsById?.signal).toBeUndefined();

    fireEvent.click(
      screen.getByRole("button", { name: catalogChipName("Signal") }),
    );
    expect(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Core principle and scope",
      }),
    ).toHaveAccessibleDescription("Finished. Edited principle");
  });

  describe("a value", () => {
    const initial: CreateFlowState = {
      title: "Oak Park Commons",
      selectedCoreValueIds: ["trust", "own", "agency"],
      coreValuesChipsSnapshot: [
        { id: "trust", label: "Trust", state: "selected" },
        { id: "own", label: "Rest", state: "selected" },
        { id: "agency", label: "Agency", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        trust: { meaning: "We say so.", signals: "" },
        own: { meaning: "We stop on Sundays.", signals: "" },
      },
      selectedCommunicationMethodIds: ["signal"],
    };
    const chip = (label: string) =>
      screen.queryByRole("button", { name: catalogChipName(label) });
    const undo = () => screen.queryByRole("button", { name: "Undo" });

    async function openReview(draft = initial) {
      const latest: { state: CreateFlowState } = { state: {} };
      render(
        <CreateFlowToastProvider>
          <FinalReviewWithStateProbe
            onState={(s) => {
              latest.state = s;
            }}
            initial={draft}
          />
        </CreateFlowToastProvider>,
      );
      await screen.findByRole("button", { name: catalogChipName("Trust") });
      return latest;
    }

    it.each(["Trust", "Rest"])(
      "comes back in its place with its words: %s",
      async (name) => {
        const latest = await openReview();
        chip(name)!.focus();
        fireEvent.click(chip(name)!);
        openSection("Deselect");
        expect(latest.state.selectedCoreValueIds).toHaveLength(2);
        expect(chip(name)).not.toBeInTheDocument();
        expect(
          screen.getByText(`${name} was removed from your Rule.`),
        ).toBeInTheDocument();
        await waitFor(() => expect(undo()).toHaveFocus());

        fireEvent.click(undo()!);
        expect(latest.state).toMatchObject(initial);
        expect(chip(name)).toHaveFocus();
        expect(undo()).not.toBeInTheDocument();
      },
    );

    it("closes its dialog on Save, with the new words in the draft", async () => {
      const latest = await openReview();
      fireEvent.click(chip("Rest")!);
      openSection("What does this value mean to your community?");
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "We stop on Mondays." },
      });
      openSection("Save");
      expect(latest.state).toMatchObject(initial);

      openSection("Save");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(latest.state.coreValueDetailsByChipId?.own?.meaning).toBe(
        "We stop on Mondays.",
      );
    });

    it("comes back with words that were not saved, and asks nothing first", async () => {
      const latest = await openReview();
      fireEvent.click(chip("Rest")!);
      openSection("What does this value mean to your community?");
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "We stop on Mondays." },
      });
      openSection("Save");
      openSection("Deselect");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      fireEvent.click(undo()!);
      expect(latest.state).toMatchObject(initial);

      fireEvent.click(chip("Rest")!);
      expect(
        within(screen.getByRole("dialog")).getByText("We stop on Mondays."),
      ).toBeInTheDocument();
      openSection("Save");
      expect(latest.state.coreValueDetailsByChipId?.own?.meaning).toBe(
        "We stop on Mondays.",
      );
    });

    it("comes back as the seventh of a copied Rule, which can still be finished", async () => {
      const seven = ["Trust", "A", "B", "C", "D", "E", "F"];
      const latest = await openReview({
        ...initial,
        selectedCoreValueIds: seven,
        coreValuesChipsSnapshot: seven.map((label) => ({
          id: label,
          label,
          state: "selected",
        })),
      });
      const before = buildPublishPayload(latest.state);
      expect(before.ok).toBe(true);
      fireEvent.click(chip("Trust")!);
      openSection("Deselect");
      expect(latest.state.selectedCoreValueIds).toHaveLength(6);
      fireEvent.click(undo()!);
      expect(latest.state.selectedCoreValueIds).toEqual(seven);
      expect(buildPublishPayload(latest.state)).toEqual(before);
    });

    it("leaves a written value in the list of values", async () => {
      const latest = await openReview();
      for (const name of ["Trust", "Rest"]) {
        fireEvent.click(chip(name)!);
        openSection("Deselect");
      }
      expect(latest.state.coreValuesChipsSnapshot).toEqual([
        { id: "own", label: "Rest", state: "unselected" },
        { id: "agency", label: "Agency", state: "selected" },
      ]);
    });

    it("takes the place of an agreement's message", async () => {
      const latest = await openReview();
      fireEvent.click(chip("Signal")!);
      openSection("Deselect");
      fireEvent.click(chip("Trust")!);
      openSection("Deselect");
      expect(
        screen.queryByText("Signal was removed from your Rule."),
      ).not.toBeInTheDocument();
      fireEvent.click(undo()!);
      expect(latest.state.selectedCoreValueIds).toEqual(
        initial.selectedCoreValueIds,
      );
      expect(latest.state.selectedCommunicationMethodIds).toEqual([]);
    });
  });

  it("names what a row's agreements leave open", async () => {
    render(<FinalReviewWithCustomizeSelections />);
    expect(
      (await screen.findAllByText(/^No agreement yet for/)).length,
    ).toBeGreaterThan(0);
  });

  it("counts the scopes an agreement has ticked in the row's sentence", async () => {
    function ReviewWithScopesTicked() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Oak Park Commons",
          selectedDecisionApproachIds: ["lazy-consensus"],
          decisionApproachDetailsById: {
            "lazy-consensus": {
              ...decisionApproachPresetFor("lazy-consensus"),
              selectedApplicableScope: [
                "Changing this Rule",
                "Spending over $500",
              ],
            },
          },
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<ReviewWithScopesTicked />);
    expect(
      await screen.findByText(
        "No agreement yet for everyday decisions, emergencies, shared money or roles.",
      ),
    ).toBeInTheDocument();
  });
});

/**
 * An agreement opened here is a copy. Only Save on its list writes
 * `{group}MethodDetailsById[id]`; closing without it drops what was typed.
 */
describe("FinalReviewScreen — chip edit modal save semantics", () => {
  const baseSelections: CreateFlowState = {
    title: "Oak Park Commons",
    selectedCommunicationMethodIds: ["signal"],
  };

  it("shows Cancel until the user edits a field, then Save", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={baseSelections}
      />,
    );
    void latest;

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(
      within(dialog).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    typePrinciple("Edited principle");
    openSection("Done");
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("writes edits into communicationMethodDetailsById when Save is clicked", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={baseSelections}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    const dialog = await screen.findByRole("dialog");
    typePrinciple("Edited principle");
    openSection("Done");
    expect(latest.communicationMethodDetailsById?.signal?.corePrinciple).toBeUndefined();
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        latest.communicationMethodDetailsById?.signal?.corePrinciple,
      ).toBe("Edited principle");
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("discards typed edits when the modal closes without Save", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={baseSelections}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    typePrinciple("Should NOT persist");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await confirmDiscardCustomizeEdits();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(latest.communicationMethodDetailsById).toBeUndefined();
  });

  it("blocks tab close while chip edits are unsaved", async () => {
    render(
      <FinalReviewWithStateProbe
        onState={() => {
          /* noop */
        }}
        initial={baseSelections}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    expect(dispatchBeforeUnload()).toBe(false);
    typePrinciple("Unsaved on tab close");
    expect(dispatchBeforeUnload()).toBe(true);
  });

  it("gives a community's own agreement without sections a box to write in", async () => {
    const customId = "550e8400-e29b-41d4-a716-446655440000";
    render(
      <FinalReviewWithStateProbe
        onState={() => {}}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: [customId],
          customMethodCardMetaById: {
            [customId]: {
              label: "Custom Comm",
              supportText: "Support line from wizard",
            },
          },
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Custom Comm") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("textbox", { name: "Name this agreement" }),
    ).toHaveValue("Custom Comm");
    expect(
      within(dialog).getByRole("textbox", {
        name: "What does your community do?",
      }),
    ).toHaveValue("");
    expect(
      within(dialog).getByRole("textbox", { name: "Summary" }),
    ).toHaveValue("Support line from wizard");
    expect(
      screen.queryByRole("button", { name: "Custom Comm, missing words" }),
    ).not.toBeInTheDocument();
  });

  it("shows custom communication chip when template sections exist (customize-from-template)", async () => {
    const customId = "550e8400-e29b-41d4-a716-446655440999";
    render(
      <FinalReviewWithStateProbe
        onState={() => {}}
        initial={{
          title: "Oak Park Commons",
          sections: [
            {
              categoryName: "Communication",
              entries: [{ title: "Signal", body: "…" }],
            },
          ],
          selectedCommunicationMethodIds: ["signal", customId],
          customMethodCardMetaById: {
            [customId]: {
              label: "Garden IRC",
              supportText: "Support line from wizard",
            },
          },
        }}
      />,
    );

    expect(
      await screen.findByRole("button", { name: catalogChipName("Garden IRC") }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: catalogChipName("Signal") })).toBeInTheDocument();
  });

  it("shows editable field blocks for user-authored communication chips when configured", async () => {
    const customId = "550e8400-e29b-41d4-a716-446655440000";
    render(
      <FinalReviewWithStateProbe
        onState={() => {}}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: [customId],
          customMethodCardMetaById: {
            [customId]: {
              label: "Custom Comm",
              supportText: "Support line from wizard",
            },
          },
          customMethodCardFieldBlocksById: {
            [customId]: [
              {
                kind: "text",
                id: "f1",
                blockTitle: "Notes",
                placeholderText: "Detail here",
              },
            ],
          },
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Custom Comm") }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("button", { name: "Notes" }),
    ).toHaveAccessibleDescription(/Detail here/);
    openSection("Notes");
    expect(
      screen.getByRole("textbox", { name: "Name this section" }),
    ).toHaveValue("Notes");
    expect(
      screen.getByRole("textbox", { name: "What does your community do?" }),
    ).toHaveValue("Detail here");
  });

  it("persists field block edits for user-authored communication chips on Save", async () => {
    const customId = "550e8400-e29b-41d4-a716-446655440000";
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          selectedCommunicationMethodIds: [customId],
          customMethodCardMetaById: {
            [customId]: {
              label: "Custom Comm",
              supportText: "Support line from wizard",
            },
          },
          customMethodCardFieldBlocksById: {
            [customId]: [
              {
                kind: "text",
                id: "f1",
                blockTitle: "Notes",
                placeholderText: "Detail here",
              },
            ],
          },
        }}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: catalogChipName("Custom Comm") }),
    );
    const dialog = await screen.findByRole("dialog");
    openSection("Notes");
    fireEvent.change(
      screen.getByRole("textbox", { name: "What does your community do?" }),
      { target: { value: "Saved detail" } },
    );
    openSection("Done");
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        latest.customMethodCardFieldBlocksById?.[customId]?.[0],
      ).toMatchObject({
        kind: "text",
        placeholderText: "Saved detail",
      });
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renames an agreement, and an emptied name goes back to the old one", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={baseSelections}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    openSection("Edit name and summary");
    const name = () => screen.getByRole("textbox", { name: "Name" });
    expect(name()).toHaveValue("Signal");
    fireEvent.change(name(), { target: { value: " " } });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      within(screen.getByRole("dialog")).getByRole("heading", {
        name: "Signal",
      }),
    ).toBeInTheDocument();

    openSection("Edit name and summary");
    fireEvent.change(name(), { target: { value: "Our Signal group" } });
    openSection("Done");
    openSection("Save");
    expect(latest.customMethodCardMetaById?.signal?.label).toBe(
      "Our Signal group",
    );
    expect(
      screen.getByRole("button", { name: catalogChipName("Our Signal group") }),
    ).toBeInTheDocument();
  });

  it("saves added sections in the order they were moved to", async () => {
    let latest: CreateFlowState = {};
    const section = (id: string, blockTitle: string) => ({
      kind: "text" as const,
      id,
      blockTitle,
      placeholderText: `Words of ${blockTitle}`,
    });
    render(
      <FinalReviewWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          ...baseSelections,
          customMethodCardFieldBlocksById: {
            signal: [section("a", "Phones"), section("b", "Quiet hours")],
          },
        }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: catalogChipName("Signal") }));
    openSection("Quiet hours");
    expect(
      screen.getByRole("button", { name: "Move Quiet hours down" }),
    ).toBeDisabled();
    openSection("Move Quiet hours up");
    openSection("Done");
    openSection("Save");
    expect(
      latest.customMethodCardFieldBlocksById?.signal?.map((b) => b.id),
    ).toEqual(["b", "a"]);
  });
});

function FinalReviewEditPublishedWithStateProbe({
  onState,
  initial,
}: {
  onState: (_state: CreateFlowState) => void;
  initial: CreateFlowState;
}) {
  const { state, replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(initial);
  }, [replaceState, initial]);
  useEffect(() => {
    onState(state);
  }, [state, onState]);
  return <FinalReviewScreen variant="editPublished" />;
}

describe("FinalReviewScreen — edit published title and description", () => {
  it("renders edit-published lockup copy", () => {
    render(<FinalReviewScreen variant="editPublished" />);
    expect(
      screen.getByRole("heading", { name: "Edit your Rule" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Open a value or agreement to read it in full or change its words.",
      ),
    ).toBeInTheDocument();
  });

  it("exposes click-to-edit title and description on default final review", () => {
    render(
      <FinalReviewWithFlowState
        title="Oak"
        communityContext="Visible body"
      />,
    );
    expect(screen.getByTestId("rule-title-edit")).toBeInTheDocument();
    expect(screen.getByTestId("rule-description-edit")).toBeInTheDocument();
  });

  it("shows name and description as text on the template path, with no text input", async () => {
    function TemplatePathHarness() {
      const { replaceState } = useCreateFlow();
      useLayoutEffect(() => {
        replaceState({
          title: "Eastside Tenants Union",
          communityContext: "Neighbors sharing a building.",
          pendingTemplateAction: {
            slug: "woodline",
            mode: "useWithoutChanges",
          },
        });
      }, [replaceState]);
      return <FinalReviewScreen />;
    }
    render(<TemplatePathHarness />);
    await waitFor(() => {
      expect(screen.getByText("Eastside Tenants Union")).toBeInTheDocument();
    });
    expect(
      screen.getByText("Neighbors sharing a building."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: /What is your community called/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("textbox"),
    ).not.toBeInTheDocument();
  });

  it("opens Save modal from title click and updates title", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewEditPublishedWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          communityContext: "Original",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );

    fireEvent.click(await screen.findByTestId("rule-title-edit"));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByRole("textbox", {
      name: /What is your community called/i,
    });
    fireEvent.change(input, { target: { value: "Renamed Commons" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(latest.title).toBe("Renamed Commons");
    });
  });

  it("opens Save modal from description click and updates communityContext + summary", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewEditPublishedWithStateProbe
        onState={(s) => {
          latest = s;
        }}
        initial={{
          title: "Oak Park Commons",
          communityContext: "Original",
          summary: "Original",
          selectedCommunicationMethodIds: ["signal"],
        }}
      />,
    );
    void latest;

    fireEvent.click(await screen.findByTestId("rule-description-edit"));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByRole("textbox", {
      name: /What does your community do/i,
    });
    fireEvent.change(input, { target: { value: "Updated copy" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(latest.communityContext).toBe("Updated copy");
      expect(latest.summary).toBe("Updated copy");
    });
  });
});

describe("FinalReviewScreen — empty sections", () => {
  const OWN_DECISION = "00000000-0000-4000-8000-000000000201";
  const OWN_CONFLICT = "00000000-0000-4000-8000-000000000202";
  const signal = {
    corePrinciple: "We talk in the open.",
    logisticsAdmin: "Post in Signal.",
    codeOfConduct: "",
  };
  const oneEmpty: CreateFlowState = {
    title: "Oak Park Commons",
    selectedCommunicationMethodIds: ["signal"],
    selectedMembershipMethodIds: ["open-admission"],
    selectedDecisionApproachIds: [OWN_DECISION],
    selectedConflictManagementIds: [OWN_CONFLICT],
    communicationMethodDetailsById: { signal },
    membershipMethodDetailsById: {
      "open-admission": {
        eligibility: "Anyone who shares the work.",
        joiningProcess: "Show up.",
        expectations: "Keep the keys.",
      },
    },
    customMethodCardMetaById: {
      [OWN_DECISION]: { label: "Show of hands", supportText: "We vote." },
      [OWN_CONFLICT]: { label: "Tea first", supportText: "We sit down." },
    },
  };

  function Review({
    draft,
    variant,
  }: {
    draft: CreateFlowState;
    variant?: "editPublished";
  }) {
    const { replaceState } = useCreateFlow();
    useLayoutEffect(() => {
      replaceState(draft);
    }, [replaceState, draft]);
    return <FinalReviewScreen variant={variant} />;
  }

  it("says once, above the Rule, that one section is empty", () => {
    render(<Review draft={oneEmpty} />);
    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent(
      "1 section has nothing written yetYou can finish now and write them later: Signal.",
    );
    expect(
      notice.compareDocumentPosition(screen.getByRole("article")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("counts them all and names each agreement", () => {
    render(
      <Review
        draft={{
          ...oneEmpty,
          communicationMethodDetailsById: {
            signal: { ...signal, logisticsAdmin: "" },
          },
          membershipMethodDetailsById: {
            "open-admission": {
              eligibility: "Anyone who shares the work.",
              joiningProcess: "",
              expectations: "Keep the keys.",
            },
          },
        }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "3 sections have nothing written yetYou can finish now and write them later: Signal, Open admission.",
    );
  });

  it("goes away when the section is written", async () => {
    render(<Review draft={oneEmpty} />);
    fireEvent.click(screen.getByRole("button", { name: /^Signal/ }));
    openSection("Norms");
    fireEvent.change(
      screen.getByRole("textbox", {
        name: "What do we always do or never do?",
      }),
      { target: { value: "No pile-ons." } },
    );
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Done" }));
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("waits while something else stops Finish", () => {
    render(
      <Review draft={{ ...oneEmpty, selectedMembershipMethodIds: [] }} />,
    );
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is not there while someone edits a finished Rule", () => {
    render(<Review draft={oneEmpty} variant="editPublished" />);
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
