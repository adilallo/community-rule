import React from "react";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../../app/(app)/create/context/CreateFlowContext";
import { useMethodCardDeckOrdering } from "../../../app/(app)/create/hooks/useMethodCardDeckOrdering";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { MessagesProvider } from "../../../app/contexts/MessagesContext";
import { mergePresetMethodsWithCustom } from "../../../lib/create/mergePresetMethodsWithCustom";
import messages from "../../../messages/en/index";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MessagesProvider messages={messages}>
      <CreateFlowProvider>{children}</CreateFlowProvider>
    </MessagesProvider>
  );
}

function renderDeck(initial: CreateFlowState) {
  const { result } = renderHook(
    () => {
      const { state, updateState } = useCreateFlow();
      return {
        updateState,
        deck: useMethodCardDeckOrdering(
          "communication",
          mergePresetMethodsWithCustom(
            messages.create.customRule.communication.methods,
            state.selectedCommunicationMethodIds ?? [],
            state.customMethodCardMetaById,
          ),
          state.selectedCommunicationMethodIds ?? [],
        ),
      };
    },
    { wrapper },
  );
  act(() => result.current.updateState(initial));
  return {
    deck: () => result.current.deck,
    pick: (ids: string[]) =>
      act(() =>
        result.current.updateState({ selectedCommunicationMethodIds: ids }),
      ),
  };
}

const TEMPLATE_START: CreateFlowState = {
  pendingTemplateAction: { slug: "consensus", mode: "customize" },
};

describe("useMethodCardDeckOrdering", () => {
  it.each([
    ["a blank start", {}],
    ["a template", TEMPLATE_START],
  ])("moves no card when one is picked after %s", (_name, initial) => {
    const { deck, pick } = renderDeck(initial);
    const compact = deck().compactCardIds;
    const everyCard = deck().sampleCards.map((card) => card.id);

    pick([compact[2]]);
    pick([compact[1], compact[2]]);

    expect(deck().compactCardIds).toEqual(compact);
    expect(deck().sampleCards.map((card) => card.id)).toEqual(everyCard);
  });

  it("shows a card picked from See all after the first seven", () => {
    const { deck, pick } = renderDeck({});
    const compact = deck().compactCardIds;
    expect(compact).toHaveLength(7);

    pick(["newsletter"]);

    expect(deck().compactCardIds).toEqual([...compact, "newsletter"]);
    expect(deck().compactLimit).toBe(8);
  });

  it("says nothing is written yet on an own card with no words", () => {
    const { deck } = renderDeck({
      selectedCommunicationMethodIds: ["own-empty", "own-words"],
      customMethodCardMetaById: {
        "own-empty": { label: "Potluck", supportText: "" },
        "own-words": { label: "Notice board", supportText: "" },
      },
      customMethodCardFieldBlocksById: {
        "own-words": [
          {
            kind: "text",
            id: "words",
            blockTitle: "Where it hangs",
            placeholderText: "By the kitchen door.",
          },
        ],
      },
    });
    const line = (id: string) =>
      deck().sampleCards.find((card) => card.id === id)?.supportText;

    expect(line("own-empty")).toBe("Nothing written yet");
    expect(line("own-words")).toBe("");
  });
});
