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
import { templateCardIdsForDeck } from "../../../lib/create/templatePath";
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

  it.each([
    "communication",
    "membership",
    "decisionApproaches",
    "conflictManagement",
  ] as const)(
    "shows only the template's own %s cards, and a later pick after them",
    (section) => {
      const { deck, pick } = renderDeck(TEMPLATE_START, section);
      const everyCard = deck().sampleCards.map((card) => card.id);
      const own = templateCardIdsForDeck("consensus", section);
      expect(deck().compactCardIds).toEqual(own);
      expect(everyCard.slice(0, own.length)).toEqual(own);
      expect(everyCard.length).toBeGreaterThan(own.length);
      expect(deck().sampleCards.some((card) => card.recommended)).toBe(false);

      pick([everyCard[7]]);
      expect(deck().compactCardIds).toEqual([...own, everyCard[7]]);
      expect(deck().compactLimit).toBe(own.length + 1);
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

  it("sums up an own agreement with its summary, or how its first section starts", () => {
    const { deck } = renderDeck({
      selectedCommunicationMethodIds: ["own-empty", "own-words", "own-summary"],
      customMethodCardMetaById: {
        "own-empty": { label: "Potluck", supportText: "" },
        "own-words": { label: "Notice board", supportText: "" },
        "own-summary": { label: "Radio net", supportText: "We talk by radio." },
      },
      customMethodCardFieldBlocksById: {
        "own-words": [
          {
            kind: "text",
            id: "words",
            blockTitle: "Where it hangs",
            placeholderText: "By the kitchen door. Anyone can pin a note.",
          },
        ],
        "own-summary": [
          {
            kind: "text",
            id: "words",
            blockTitle: "",
            placeholderText: "Channel 5 at 7 pm.",
          },
        ],
      },
    });
    const line = (id: string) =>
      deck().sampleCards.find((card) => card.id === id)?.supportText;

    expect(line("own-empty")).toBe("Nothing written yet");
    expect(line("own-words")).toBe("By the kitchen door.");
    expect(line("own-summary")).toBe("We talk by radio.");
  });
});
