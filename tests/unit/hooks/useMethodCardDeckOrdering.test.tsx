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
import { searchDeckCards } from "../../../lib/create/searchDeckCards";
import { mergePresetMethodsWithCustom } from "../../../lib/create/mergePresetMethodsWithCustom";
import messages from "../../../messages/en/index";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MessagesProvider messages={messages}>
      <CreateFlowProvider>{children}</CreateFlowProvider>
    </MessagesProvider>
  );
}

type Section = Parameters<typeof useMethodCardDeckOrdering>[0];
type MethodEntries = Parameters<typeof useMethodCardDeckOrdering>[1];

const SELECTED_KEY = {
  communication: "selectedCommunicationMethodIds",
  membership: "selectedMembershipMethodIds",
  decisionApproaches: "selectedDecisionApproachIds",
  conflictManagement: "selectedConflictManagementIds",
} as const;

function renderDeck(
  initial: CreateFlowState,
  section: Section = "communication",
) {
  const selectedKey = SELECTED_KEY[section];
  const { result } = renderHook(
    () => {
      const { state, updateState } = useCreateFlow();
      return {
        updateState,
        deck: useMethodCardDeckOrdering(
          section,
          mergePresetMethodsWithCustom(
            messages.create.customRule[section].methods as MethodEntries,
            state[selectedKey] ?? [],
            state.customMethodCardMetaById,
          ),
          state[selectedKey] ?? [],
        ),
      };
    },
    { wrapper },
  );
  act(() => result.current.updateState(initial));
  return {
    deck: () => result.current.deck,
    pick: (ids: string[]) =>
      act(() => result.current.updateState({ [selectedKey]: ids })),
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

  it.each(["communication", "membership"] as const)(
    "shows every %s card at once after a template",
    (section) => {
      const { deck } = renderDeck(TEMPLATE_START, section);
      expect(deck().showsEveryCard).toBe(true);
      expect(deck().compactLimit).toBe(deck().sampleCards.length);
      expect(deck().sampleCards.some((card) => card.recommended)).toBe(false);
      expect(renderDeck({}, section).deck().showsEveryCard).toBe(false);
    },
  );

  it.each(["decisionApproaches", "conflictManagement"] as const)(
    "shows five %s cards after a template and a later pick after them",
    (section) => {
      const { deck, pick } = renderDeck(TEMPLATE_START, section);
      const everyCard = deck().sampleCards.map((card) => card.id);
      const compact = deck().compactCardIds;
      expect(deck().showsEveryCard).toBe(false);
      expect(compact).toEqual(everyCard.slice(0, 5));

      pick([everyCard[7]]);
      expect(deck().compactCardIds).toEqual([...compact, everyCard[7]]);
    },
  );

  it.each([
    ["a blank start", {}],
    ["a template", TEMPLATE_START],
  ])(
    "a search for chat finds what chats, names first, after %s",
    (_n, start) => {
      const found = searchDeckCards(
        renderDeck(start).deck().sampleCards,
        "chat",
      ).map((card) => card.id);

      expect(found[0]).toBe("chat-channels");
      expect(found).toContain("signal");
    },
  );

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
