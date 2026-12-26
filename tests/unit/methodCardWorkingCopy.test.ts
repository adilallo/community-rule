import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  MAX_ADDED_PARTS,
  type CustomMethodCardFieldBlock,
} from "../../lib/create/customMethodCardFieldBlocks";
import {
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import {
  addMethodCardPart,
  commitMethodCard,
  decisionStepsWithShare,
  deselectMethodCard,
  differsFromLibraryCard,
  hasLibraryWords,
  hasMethodCardChanged,
  isMethodCardPartFinished,
  methodCardHasNoWords,
  methodCardPartIds,
  moveMethodCardPart,
  openMethodCardWorkingCopy,
  putBackMethodCard,
  removeMethodCardPart,
  resetMethodCard,
  savedMethodCard,
  visitMethodCardPart,
  type MethodCardDetails,
  type MethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import type { MethodFacetGroupKey } from "../../lib/create/removeMethodCardFromFacetSelection";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";
import {
  HARVEST_CARD,
  NAMED_ONLY_CARD,
  RADIO_NET_CARD,
  savedCardsState,
} from "../fixtures/savedCards";
import earlier from "../fixtures/earlierLibraryWords.json";

const LOST_PHONE: CustomMethodCardFieldBlock = {
  kind: "text",
  id: "lost-phone",
  blockTitle: "When a phone is lost",
  placeholderText: "Tell a shed keeper the same day.",
};

const SAVED_CARDS: readonly (readonly [MethodFacetGroupKey, string])[] = [
  ["communication", "signal"],
  ["communication", "how-we-run-meetings"],
  ["communication", RADIO_NET_CARD],
  ["membership", "orientation"],
  ["membership", NAMED_ONLY_CARD],
  ["decisionApproaches", "consensus-decision-making"],
  ["decisionApproaches", HARVEST_CARD],
  ["conflictManagement", "mediation"],
];

const open = (
  group: MethodFacetGroupKey,
  cardId: string,
  state: CreateFlowState = savedCardsState,
) => openMethodCardWorkingCopy(state, group, cardId);

const write = (
  copy: MethodCardWorkingCopy,
  words: Record<string, unknown>,
): MethodCardWorkingCopy => ({
  ...copy,
  details: { ...copy.details, ...words } as MethodCardDetails,
});

/** The draft with a patch applied the way the create flow applies one. */
const applied = (
  state: CreateFlowState,
  patch: Partial<CreateFlowState>,
): CreateFlowState => JSON.parse(JSON.stringify({ ...state, ...patch }));

/** The copy that "Make a copy" makes of the published Rule. */
function copyOf(state: CreateFlowState): CreateFlowState {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return createFlowStateFromPublishedRule({
    id: "rule-1",
    title: result.title,
    summary: null,
    document: normalizePublishedDocumentForEdit(
      JSON.parse(JSON.stringify(result.document)),
    ),
  });
}

const LIBRARY_CARDS = (
  [
    ["communication", communication],
    ["membership", membership],
    ["decisionApproaches", decisionApproaches],
    ["conflictManagement", conflictManagement],
  ] as const
).flatMap(([group, { methods }]) =>
  methods.map(({ id }): [MethodFacetGroupKey, string] => [group, id]),
);

describe("opening a card", () => {
  it("opens a library card with the library's words, its own scope ticked and its level", () => {
    const copy = open("decisionApproaches", "weighted-voting");
    expect(copy.name).toBe("Weighted voting");
    expect(copy.summary).not.toBe("");
    expect(copy.details).toMatchObject({
      ...decisionApproachPresetFor("weighted-voting"),
      consensusLevel: 51,
      selectedApplicableScope: [
        "Owner or shareholder decisions",
        "Token votes",
        "Big decisions",
      ],
    });
    expect(copy.visitedPartIds).toEqual([]);
  });

  it("leaves a card in the Rule empty when the draft holds no words for it", () => {
    const state = { selectedDecisionApproachIds: ["weighted-voting"] };
    const copy = open("decisionApproaches", "weighted-voting", state);
    expect(methodCardHasNoWords(copy)).toBe(true);
    expect(copy.visitedPartIds).toEqual(["applicableScope", "consensusLevel"]);
    expect(copy).toEqual(
      savedMethodCard(state, "decisionApproaches", "weighted-voting"),
    );
    expect(differsFromLibraryCard(copy)).toBe(true);
  });

  it("lists the consensus level third on a decision card", () => {
    expect(
      methodCardPartIds(open("decisionApproaches", "weighted-voting")),
    ).toEqual([
      "corePrinciple",
      "applicableScope",
      "consensusLevel",
      "stepByStepInstructions",
      "objectionsDeadlocks",
    ]);
  });

  it("keeps the scope a community ticked", () => {
    expect(
      open("decisionApproaches", "consensus-decision-making").details,
    ).toMatchObject({
      applicableScope: ["Money", "Our shed"],
      selectedApplicableScope: ["Our shed"],
      consensusLevel: 80,
    });
  });

  it("marks the written parts of a card in the Rule as finished", () => {
    const copy = open("communication", "how-we-run-meetings");
    expect(
      methodCardPartIds(copy).filter((id) =>
        isMethodCardPartFinished(copy, id),
      ),
    ).toEqual(["logisticsAdmin"]);
  });

  it("opens a community's own card with only the parts it added", () => {
    const copy = open("communication", RADIO_NET_CARD);
    expect(copy.name).toBe("Tuesday radio net");
    expect(methodCardPartIds(copy)).toEqual([
      "radio-how",
      "radio-who",
      "radio-map",
      "radio-share",
      "radio-blank",
    ]);
  });

  it("opens an unknown id as an empty card of the community's own", () => {
    const copy = open("membership", "8c0e2f64-3c1b-4a57-9d25-0f6a1b2c3d4e");
    expect(copy.name).toBe("");
    expect(methodCardPartIds(copy)).toEqual([]);
    expect(methodCardHasNoWords(copy)).toBe(true);
  });

  it("puts the copies an old Customize saved back into the card", () => {
    const copy = open("communication", "signal", {
      ...savedCardsState,
      customMethodCardFieldBlocksById: {
        signal: [
          {
            kind: "text",
            id: "facet-codeOfConduct",
            blockTitle: "Norms",
            placeholderText: "No photos of borrowers or their homes.",
          },
          LOST_PHONE,
        ],
      },
    });
    expect(copy.details).toMatchObject({
      corePrinciple: "One group chat for everyone who lends.",
      codeOfConduct: "No photos of borrowers or their homes.",
    });
    expect(copy.addedParts).toEqual([LOST_PHONE]);
  });
});

describe("a check on a part", () => {
  it("shows once the part was opened and has words", () => {
    const opened = write(open("membership", "ending-a-membership"), {
      eligibility: "",
    });
    const visited = visitMethodCardPart(opened, "eligibility");
    const written = write(opened, { eligibility: "Shed keepers." });
    expect(isMethodCardPartFinished(visited, "eligibility")).toBe(false);
    expect(isMethodCardPartFinished(written, "eligibility")).toBe(false);
    expect(
      isMethodCardPartFinished(
        visitMethodCardPart(written, "eligibility"),
        "eligibility",
      ),
    ).toBe(true);
  });
});

describe("added parts", () => {
  it("adds, moves and removes a part and forgets that it was opened", () => {
    const signal = open("communication", "signal");
    const added = visitMethodCardPart(
      addMethodCardPart(signal, LOST_PHONE),
      LOST_PHONE.id,
    );
    expect(added.addedParts.map((part) => part.id)).toEqual([
      "signal-extra",
      "lost-phone",
    ]);
    const moved = moveMethodCardPart(added, "lost-phone", -1);
    expect(moved.addedParts.map((part) => part.id)).toEqual([
      "lost-phone",
      "signal-extra",
    ]);
    expect(moveMethodCardPart(moved, "lost-phone", -1).addedParts).toEqual(
      moved.addedParts,
    );
    const removed = removeMethodCardPart(moved, "lost-phone");
    expect(hasMethodCardChanged(signal, removed)).toBe(false);
    expect(removed.visitedPartIds).not.toContain("lost-phone");
  });

  it("stops at the number of parts the server saves", () => {
    let copy = open("communication", "loomio");
    for (let i = 0; i <= MAX_ADDED_PARTS; i += 1) {
      copy = addMethodCardPart(copy, { ...LOST_PHONE, id: `part-${i}` });
    }
    expect(copy.addedParts).toHaveLength(MAX_ADDED_PARTS);
  });
});

describe("what counts as a change", () => {
  it("is words, name, summary, scope or parts, not opening a part", () => {
    const opened = open("decisionApproaches", "consensus-decision-making");
    expect(
      hasMethodCardChanged(
        opened,
        visitMethodCardPart(opened, "corePrinciple"),
      ),
    ).toBe(false);
    for (const changed of [
      { ...opened, name: "How we agree" },
      { ...opened, summary: "We talk it through." },
      write(opened, { corePrinciple: "" }),
      write(opened, { selectedApplicableScope: ["Money", "Our shed"] }),
      write(opened, { consensusLevel: 75 }),
      addMethodCardPart(opened, LOST_PHONE),
    ]) {
      expect(hasMethodCardChanged(opened, changed)).toBe(true);
    }
  });
});

describe("a card with no words", () => {
  it("is one with no text and no added part, whatever scope it came with", () => {
    expect(
      methodCardHasNoWords(
        savedMethodCard({}, "decisionApproaches", "lazy-consensus"),
      ),
    ).toBe(true);
    expect(methodCardHasNoWords(open("membership", NAMED_ONLY_CARD))).toBe(
      true,
    );
    expect(methodCardHasNoWords(open("membership", "orientation"))).toBe(false);
    expect(methodCardHasNoWords(open("decisionApproaches", HARVEST_CARD))).toBe(
      false,
    );
    expect(
      methodCardHasNoWords({
        ...open("membership", NAMED_ONLY_CARD),
        summary: "Neighbors who lend a hand.",
      }),
    ).toBe(false);
  });
});

describe("whose words a section holds", () => {
  it.each(LIBRARY_CARDS)(
    "are the library's in every section of an untouched %s card: %s",
    (group, cardId) => {
      const opened = open(group, cardId, {});
      for (const partId of methodCardPartIds(opened)) {
        expect(hasLibraryWords(opened, partId), partId).toBe(true);
        if (partId === "consensusLevel") continue;
        const changed =
          partId === "applicableScope"
            ? { selectedApplicableScope: ["Tools"] }
            : { [partId]: "Ours." };
        expect(hasLibraryWords(write(opened, changed), partId), partId).toBe(
          false,
        );
      }
    },
  );

  it("are the library's in an earlier text, with scopes in another order and a moved share", () => {
    expect(
      hasLibraryWords(
        write(open("communication", "signal", {}), {
          logisticsAdmin: earlier.signalLogistics,
        }),
        "logisticsAdmin",
      ),
    ).toBe(true);

    const vote = open("decisionApproaches", "weighted-voting", {});
    const scopes = [
      "Owner or shareholder decisions",
      "Token votes",
      "Big decisions",
    ];
    expect(
      hasLibraryWords(
        write(vote, { selectedApplicableScope: [...scopes].reverse() }),
        "applicableScope",
      ),
    ).toBe(true);
    expect(
      hasLibraryWords(
        write(vote, { selectedApplicableScope: scopes.slice(1) }),
        "applicableScope",
      ),
    ).toBe(false);

    const id = "consensus-decision-making";
    const consensus = open("decisionApproaches", id, {});
    const { stepByStepInstructions: steps, consensusLevel } =
      decisionApproachPresetFor(id);
    const moved = write(consensus, {
      consensusLevel: 80,
      stepByStepInstructions: decisionStepsWithShare(
        id,
        steps,
        consensusLevel,
        80,
      ),
    });
    expect(hasLibraryWords(moved, "stepByStepInstructions")).toBe(true);
  });

  it("are never the library's in a community's own agreement", () => {
    const own = open("communication", RADIO_NET_CARD);
    for (const partId of methodCardPartIds(own)) {
      expect(hasLibraryWords(own, partId)).toBe(false);
    }
  });
});

describe("going back to the library card", () => {
  it("knows an untouched card from a changed one", () => {
    const untouched = open("membership", "ending-a-membership");
    expect(differsFromLibraryCard(untouched)).toBe(false);
    expect(
      differsFromLibraryCard(
        write(untouched, { eligibility: "Shed keepers." }),
      ),
    ).toBe(true);
    expect(differsFromLibraryCard(open("communication", RADIO_NET_CARD))).toBe(
      false,
    );
  });

  it("calls a part left empty a change, so the library's words can come back", () => {
    const erased = write(open("membership", "ending-a-membership"), {
      eligibility: "",
    });
    expect(differsFromLibraryCard(erased)).toBe(true);
    expect(resetMethodCard(erased).details).toEqual(
      membershipPresetFor("ending-a-membership"),
    );
  });

  it.each(LIBRARY_CARDS)(
    "does not call an untouched %s card a change once it is saved, published or copied: %s",
    (group, cardId) => {
      const opened = open(group, cardId, {});
      expect(differsFromLibraryCard(opened)).toBe(false);
      const added = applied({ title: "Shed" }, commitMethodCard({}, opened));
      const saved = open(group, cardId, added);
      expect(differsFromLibraryCard(saved)).toBe(false);
      expect(differsFromLibraryCard(open(group, cardId, copyOf(added)))).toBe(
        false,
      );
    },
  );

  describe("when the library's words changed since", () => {
    const EARLIER = earlier.supermajorityCorePrinciple;
    const withWords = (
      group: MethodFacetGroupKey,
      cardId: string,
      words: Record<string, string>,
    ) => write(open(group, cardId, {}), words);

    it("does not call the earlier Supermajority reason a change", () => {
      expect(EARLIER).not.toBe(
        decisionApproachPresetFor("supermajority-rule").corePrinciple,
      );
      expect(
        differsFromLibraryCard(
          withWords("decisionApproaches", "supermajority-rule", {
            corePrinciple: EARLIER,
          }),
        ),
      ).toBe(false);
    });

    it.each([
      ["one word changed in it", EARLIER.replace("every high bar", "each bar")],
      ["a sentence added to it", `${EARLIER} We vote in June.`],
    ])("calls it a change with %s", (_case, corePrinciple) => {
      expect(corePrinciple).not.toBe(EARLIER);
      expect(
        differsFromLibraryCard(
          withWords("decisionApproaches", "supermajority-rule", {
            corePrinciple,
          }),
        ),
      ).toBe(true);
    });

    it.each<[MethodFacetGroupKey, string, Record<string, string>]>([
      ["communication", "signal", { logisticsAdmin: earlier.signalLogistics }],
      [
        "decisionApproaches",
        "petition-and-referendum",
        { stepByStepInstructions: earlier.petitionSteps },
      ],
      [
        "conflictManagement",
        "safety-lead",
        { corePrinciple: earlier.safetyLeadCorePrinciple },
      ],
    ])("does not call untouched earlier words in %s a change", (...card) => {
      const [, , words] = card;
      expect(differsFromLibraryCard(withWords(...card))).toBe(false);
      const [[field, text]] = Object.entries(words);
      expect(
        differsFromLibraryCard(
          withWords(card[0], card[1], { [field]: `${text} Ours.` }),
        ),
      ).toBe(true);
    });

    it("knows an earlier summary and keeps it when the card is saved", () => {
      const summary = earlier.endingAMembershipSummary;
      const card = open("membership", "ending-a-membership");
      const saved = { ...card, summary };
      expect(card.summary).not.toBe(summary);
      expect(differsFromLibraryCard(saved)).toBe(false);
      expect(
        commitMethodCard({}, saved).customMethodCardMetaById?.[card.cardId],
      ).toEqual({ label: card.name, supportText: summary });
      expect(
        differsFromLibraryCard({ ...card, summary: `${summary} Ours.` }),
      ).toBe(true);
      expect(differsFromLibraryCard({ ...saved, name: "Goodbyes" })).toBe(true);
    });

    it("knows an earlier scope list, and calls one scope more or less a change", () => {
      const withScopes = (scopes: string[]) => {
        const card = open("decisionApproaches", "emergency-decisions");
        return {
          ...card,
          details: {
            ...card.details,
            applicableScope: earlier.emergencyScopes,
            selectedApplicableScope: scopes,
          } as MethodCardDetails,
        };
      };
      const scopes = earlier.emergencyScopes;
      expect(differsFromLibraryCard(withScopes(scopes))).toBe(false);
      expect(differsFromLibraryCard(withScopes([]))).toBe(true);
      expect(differsFromLibraryCard(withScopes(scopes.slice(1)))).toBe(true);
      expect(differsFromLibraryCard(withScopes([...scopes, "Floods"]))).toBe(
        true,
      );
    });

    it("moves the share in earlier steps and has them back at the old share", () => {
      const own = "It passes with more than half of the votes cast.";
      const moved = earlier.petitionSteps.replace(
        own,
        "It passes with at least three quarters of the votes cast.",
      );
      const follow = (steps: string, from: number, to: number) =>
        decisionStepsWithShare("petition-and-referendum", steps, from, to);
      expect(moved).not.toBe(earlier.petitionSteps);
      expect(follow(earlier.petitionSteps, 51, 75)).toBe(moved);
      expect(follow(moved, 75, 51)).toBe(earlier.petitionSteps);
    });

    it.each([
      ["majority-rule", "corePrinciple"],
      ["supermajority-rule", "objectionsDeadlocks"],
    ])("calls it a change in %s, %s", (cardId, field) => {
      expect(
        differsFromLibraryCard(
          withWords("decisionApproaches", cardId, { [field]: EARLIER }),
        ),
      ).toBe(true);
    });

    it("calls a sentence the community added a change, also one the values used to end with", () => {
      const { corePrinciple } = decisionApproachPresetFor("supermajority-rule");
      const lastSentence =
        "We acknowledge a tension with Speed (Voting twice vs opening on time).";
      expect(
        differsFromLibraryCard(
          withWords("decisionApproaches", "supermajority-rule", {
            corePrinciple: `${corePrinciple} ${lastSentence}`,
          }),
        ),
      ).toBe(true);
      const { eligibility } = membershipPresetFor("ending-a-membership");
      expect(
        differsFromLibraryCard(
          withWords("membership", "ending-a-membership", {
            eligibility: `${eligibility} ${lastSentence}`,
          }),
        ),
      ).toBe(true);
    });
  });

  it("restores the stored words and drops what was added", () => {
    const changed = open("communication", "signal");
    const reset = resetMethodCard(changed);
    expect(reset.addedParts).toEqual([]);
    expect(differsFromLibraryCard(reset)).toBe(false);
    expect(methodCardHasNoWords(reset)).toBe(false);
    expect(differsFromLibraryCard(changed)).toBe(true);
  });

  it("leaves a community's own card alone", () => {
    const own = open("communication", RADIO_NET_CARD);
    expect(resetMethodCard(own)).toBe(own);
  });
});

describe("saving into the Rule", () => {
  it.each(SAVED_CARDS)(
    "loses nothing when %s %s is saved as it is",
    (group, id) => {
      const copy = open(group, id);
      const state = applied(
        savedCardsState,
        commitMethodCard(savedCardsState, copy),
      );
      expect(hasMethodCardChanged(copy, open(group, id, state))).toBe(false);
      expect(open(group, id, state)).toEqual(copy);
    },
  );

  it("adds a new pick at the end with the library's words and writes no name for a library card", () => {
    const copy = write(open("membership", "ending-a-membership"), {
      eligibility: "Shed keepers.",
    });
    const patch = commitMethodCard(savedCardsState, copy);
    expect(patch.selectedMembershipMethodIds).toEqual([
      ...(savedCardsState.selectedMembershipMethodIds ?? []),
      "ending-a-membership",
    ]);
    expect(patch.customMethodCardMetaById).toEqual(
      savedCardsState.customMethodCardMetaById,
    );
    expect(patch.membershipMethodDetailsById?.["ending-a-membership"]).toEqual({
      eligibility: "Shed keepers.",
      joiningProcess: membershipPresetFor("ending-a-membership").joiningProcess,
      expectations: membershipPresetFor("ending-a-membership").expectations,
    });
  });

  it("takes a changed name off again once it is the library's", () => {
    const renamed = { ...open("membership", "orientation"), name: "First day" };
    const state = applied(
      savedCardsState,
      commitMethodCard(savedCardsState, renamed),
    );
    expect(state.customMethodCardMetaById?.orientation?.label).toBe(
      "First day",
    );
    const patch = commitMethodCard(
      state,
      resetMethodCard(open("membership", "orientation", state)),
    );
    expect(patch.customMethodCardMetaById).not.toHaveProperty("orientation");
  });
});

describe("Deselect and its undo", () => {
  it.each(SAVED_CARDS)(
    "brings %s %s back in its place with its words",
    (group, id) => {
      const { patch, removed } = deselectMethodCard(savedCardsState, group, id);
      const without = applied(savedCardsState, patch);
      expect(JSON.stringify(without)).not.toContain(id);
      expect(applied(without, putBackMethodCard(without, removed!))).toEqual(
        savedCardsState,
      );
    },
  );

  it("keeps a card that was picked in between", () => {
    const { patch, removed } = deselectMethodCard(
      savedCardsState,
      "membership",
      "orientation",
    );
    const without = applied(savedCardsState, patch);
    const picked = applied(
      without,
      commitMethodCard(
        without,
        open("membership", "ending-a-membership", without),
      ),
    );
    const back = applied(picked, putBackMethodCard(picked, removed!));
    expect(back.selectedMembershipMethodIds).toEqual([
      NAMED_ONLY_CARD,
      "orientation",
      "open-admission",
      "ending-a-membership",
    ]);
    expect(back.membershipMethodDetailsById).toHaveProperty(
      "ending-a-membership",
    );
  });

  it("does nothing for a card that is not picked, or already back", () => {
    expect(
      deselectMethodCard(savedCardsState, "membership", "ending-a-membership"),
    ).toEqual({ patch: {}, removed: null });
    const { removed } = deselectMethodCard(
      savedCardsState,
      "membership",
      "orientation",
    );
    expect(putBackMethodCard(savedCardsState, removed!)).toEqual({});
  });
});
