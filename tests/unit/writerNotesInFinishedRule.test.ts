import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  communicationPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
  writerNotesFor,
} from "../../lib/create/finalReviewChipPresets";
import {
  commitMethodCard,
  deselectMethodCard,
  draftMethodCardParts,
  openMethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  buildPrintableRuleHtmlDocument,
  exportStoredRuleAsMarkdown,
} from "../../lib/create/ruleExport";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import messages from "../../messages/en/index";

const origin = "https://communityrule.info";
const CHANGING = "changing-this-rule";

const NOTES_THAT_MUST_NOT_PRINT = [
  "is a choice this card allows",
  "A levels card can narrow this",
  "If our Rule names no method for big decisions",
  "if it lists none",
  "gives this decision to a named role",
  "These limits suit a volunteer crew",
  "Candidacy runs from six months",
  "A group too small for this lists",
];

/** A worker co-op of 2 to 5 that kept the library text of every part it filled. */
function coop(decisionIds: string[]): CreateFlowState {
  const decisions = [
    ...decisionIds,
    CHANGING,
    "on-site-lead",
    "spending-limits",
  ];
  return {
    title: "Woodline Co-op",
    selectedCommunicationMethodIds: ["records-about-people"],
    communicationMethodDetailsById: {
      "records-about-people": communicationPresetFor("records-about-people"),
    },
    selectedMembershipMethodIds: [
      "ending-a-membership",
      "rest-and-workload-limits",
      "worker-owner-candidacy",
    ],
    membershipMethodDetailsById: {
      "ending-a-membership": membershipPresetFor("ending-a-membership"),
      "rest-and-workload-limits": membershipPresetFor(
        "rest-and-workload-limits",
      ),
      "worker-owner-candidacy": membershipPresetFor("worker-owner-candidacy"),
    },
    selectedDecisionApproachIds: decisions,
    decisionApproachDetailsById: Object.fromEntries(
      decisions.map((id) => [id, decisionApproachPresetFor(id)]),
    ),
  };
}

function published(state: CreateFlowState) {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return {
    id: "rule-1",
    title: result.title,
    summary: result.summary ?? null,
    document: result.document,
  };
}

/** Every reader's version of one Rule, as plain text. */
function finishedOutputs(state: CreateFlowState): Record<string, string> {
  const rule = published(state);
  return {
    page: JSON.stringify(
      parsePublishedDocumentForCommunityRuleDisplay(rule.document),
    ),
    markdown: exportStoredRuleAsMarkdown(rule, origin),
    print: buildPrintableRuleHtmlDocument(rule, origin),
    // The PDF encodes its text by glyph, so read the model it is drawn from.
    pdf: JSON.stringify(buildRuleExportDocument(rule, origin)),
  };
}

function changeSteps(state: CreateFlowState): string {
  const { document } = published(state);
  const selections = (
    document as {
      methodSelections: {
        decisionApproaches: {
          id: string;
          sections: { stepByStepInstructions: string };
        }[];
      };
    }
  ).methodSelections.decisionApproaches;
  return selections.find((method) => method.id === CHANGING)!.sections
    .stepByStepInstructions;
}

/** The draft a writer gets when they open the published Rule to change it. */
function openForEditing(state: CreateFlowState): CreateFlowState {
  return createFlowStateFromPublishedRule(published(state)) as CreateFlowState;
}

function withSteps(state: CreateFlowState, text: string): CreateFlowState {
  return {
    ...state,
    decisionApproachDetailsById: {
      ...state.decisionApproachDetailsById,
      [CHANGING]: {
        ...state.decisionApproachDetailsById![CHANGING],
        stepByStepInstructions: text,
      },
    },
  };
}

const branches = messages.create.customRule.decisionApproaches.methods.find(
  (method) => method.id === CHANGING,
) as unknown as {
  sections: { stepByStepInstructions: string };
  finishedSections: { stepByStepInstructions: Record<string, string> };
};
const finished = branches.finishedSections.stepByStepInstructions;

describe("notes for the person writing a Rule", () => {
  it.each([
    ["modified-consensus"],
    ["majority-rule"],
    ["consensus-decision-making"],
  ])("stay off the page, the print and both exports with %s", (method) => {
    for (const [name, text] of Object.entries(
      finishedOutputs(coop([method])),
    )) {
      expect(text, name).toContain("Changing this Rule");
      for (const note of NOTES_THAT_MUST_NOT_PRINT) {
        expect(text, `${name}: ${note}`).not.toContain(note);
      }
    }
  });

  it("are kept as help text and never sit inside the text a draft inserts", () => {
    const notes = Object.values(
      writerNotesFor("membership", "worker-owner-candidacy") ?? {},
    );
    expect(notes).toHaveLength(1);
    expect(
      JSON.stringify(membershipPresetFor("worker-owner-candidacy")),
    ).not.toContain(notes[0]);
    expect(writerNotesFor("membership", "ending-a-membership")).toBeUndefined();
    expect(
      writerNotesFor("communication", "records-about-people"),
    ).toBeUndefined();
  });

  it("leave the choice to keep no records in the agreement, where every reader sees it", () => {
    for (const [name, text] of Object.entries(finishedOutputs(coop([])))) {
      expect(text, name).toContain(
        "Keeping no records about the people we serve is a choice this agreement allows.",
      );
    }
  });

  it("leave Ending a membership with its share and its turnout in numbers", () => {
    const { joiningProcess } = membershipPresetFor("ending-a-membership");
    expect(joiningProcess).toContain(
      "removal passes if at least three quarters of the active members who vote say yes. At least half of active members must vote. If we have two or more, at least two must vote. In a group of more than a hundred, a tenth is enough.",
    );
  });

  it("leave a sentence alone when the community wrote it", () => {
    const own =
      "If our Rule names no method for big decisions, the change passes when no active member objects within the fifteen days. We wrote this one ourselves.";
    const state = coop(["modified-consensus"]);
    state.decisionApproachDetailsById![CHANGING] = {
      ...state.decisionApproachDetailsById![CHANGING],
      stepByStepInstructions: own,
    };
    expect(changeSteps(state)).toBe(own);
    expect(finishedOutputs(state).markdown).toContain(own);
  });
});

describe("how Changing this Rule finishes", () => {
  it.each([
    ["no method", [], "noMethod"],
    ["only everyday cards", ["when-to-ask-the-group"], "noMethod"],
    ["a vote", ["majority-rule"], "vote"],
    ["agreement", ["consensus-decision-making"], "noVote"],
    ["agreement that falls back to a vote", ["modified-consensus"], "either"],
    [
      "a vote beside agreement",
      ["majority-rule", "consensus-decision-making"],
      "either",
    ],
    ["General meeting alone", ["general-meeting"], "vote"],
    [
      "General meeting with agreement",
      ["general-meeting", "consensus-decision-making"],
      "noVote",
    ],
    [
      "a card the community wrote",
      ["00000000-0000-4000-8000-000000000450"],
      "either",
    ],
  ] as const)("prints the branch for %s", (_name, ids, branch) => {
    const state = coop([]);
    state.selectedDecisionApproachIds = [...ids, CHANGING];
    expect(changeSteps(state)).toBe(finished[branch]);
  });

  it.each([
    ["noMethod", "when-to-ask-the-group", false],
    ["noVote", "consensus-decision-making", false],
    ["vote", "general-meeting", true],
    ["either", "00000000-0000-4000-8000-000000000450", true],
  ] as const)(
    "names three quarters beside the %s branch only when its steps do",
    (branch, method, isPrinted) => {
      const state = coop([]);
      state.selectedDecisionApproachIds = [method, CHANGING];
      expect(changeSteps(state)).toBe(finished[branch]);
      for (const [name, text] of Object.entries(finishedOutputs(state))) {
        expect(
          text.includes("Three quarters of the active members who vote"),
          name,
        ).toBe(isPrinted);
      }
    },
  );

  it("picks the branch again when a published Rule changes its method", () => {
    const first = coop(["majority-rule"]);
    expect(changeSteps(first)).toBe(finished.vote);
    const opened = openForEditing(first);
    expect(changeSteps(opened)).toBe(finished.vote);
    opened.selectedDecisionApproachIds = [
      "consensus-decision-making",
      CHANGING,
    ];
    expect(changeSteps(opened)).toBe(finished.noVote);
    const again = openForEditing(opened);
    again.selectedDecisionApproachIds = ["majority-rule", CHANGING];
    expect(changeSteps(again)).toBe(finished.vote);
  });

  it("keeps each branch in step with the library text around it", () => {
    const sentences = (text: string) => text.split(/(?<=\.) /);
    const base = sentences(branches.sections.stepByStepInstructions);
    for (const [name, text] of Object.entries(finished)) {
      const own = sentences(text);
      expect(own.slice(0, 2), name).toEqual(base.slice(0, 2));
      expect(own.at(-1), name).toBe(base.at(-1));
    }
  });
});

describe("Changing this Rule saved before its share was spelled out", () => {
  const START =
    "A member writes the change as new wording beside the old, with the reason. It goes where every member will see it and is raised at the next meeting, at least 15 days before it is decided. It is then decided as a decision of the whole group, and these fifteen days count as that method’s notice and deadline.";
  const END =
    "Each change goes into our records with its date, the old wording and the reason.";
  const SHARE =
    "vote needs at least our supermajority share of the active members who vote.";
  const oldLibrary = `${START} Where that method ends in a vote, the ${SHARE} If our Rule names no method for big decisions, the change passes when no active member objects within the fifteen days. ${END}`;

  it.each([
    ["majority-rule", "vote"],
    ["consensus-decision-making", "noVote"],
    ["modified-consensus", "either"],
  ])("prints today's branch from an untouched draft with %s", (id, branch) => {
    expect(changeSteps(withSteps(coop([id]), oldLibrary))).toBe(
      finished[branch],
    );
  });

  const EARLIER = {
    vote: `${START} The ${SHARE} ${END}`,
    either: `${START} Where that method ends in a vote, the ${SHARE} ${END}`,
    noVote: `${START} ${END}`,
  };
  const CONSENSUS = "consensus-decision-making";
  const pick = (state: CreateFlowState, ...ids: string[]) => ({
    ...state,
    selectedDecisionApproachIds: [...ids, CHANGING],
  });

  describe.each([
    [
      "vote",
      "majority-rule",
      "weighted-voting",
      "either",
      "modified-consensus",
    ],
    ["either", "modified-consensus", "lazy-consensus", "vote", "majority-rule"],
  ] as const)(
    "a Rule finished with the %s branch",
    (branch, method, alike, otherBranch, other) => {
      const stored = EARLIER[branch];
      const rule = published(coop([method]));
      const document = JSON.parse(
        JSON.stringify(rule.document).replaceAll(finished[branch], stored),
      );
      const opened = createFlowStateFromPublishedRule({
        ...rule,
        document,
      }) as CreateFlowState;

      it("keeps its words while the methods settle it the same way", () => {
        expect(
          JSON.stringify(
            parsePublishedDocumentForCommunityRuleDisplay(document),
          ),
        ).toContain(stored);
        for (const state of [
          opened,
          pick(opened, method, alike),
          pick(opened, alike),
        ]) {
          expect(changeSteps(state)).toBe(stored);
          expect(changeSteps(openForEditing(state))).toBe(stored);
        }
      });

      it("prints another branch in the same earlier words", () => {
        const changed = pick(opened, other);
        expect(changeSteps(changed)).toBe(EARLIER[otherBranch]);
        expect(changeSteps(openForEditing(changed))).toBe(EARLIER[otherBranch]);
        expect(changeSteps(pick(opened, CONSENSUS))).toBe(EARLIER.noVote);
        // This one never changed.
        expect(changeSteps(pick(opened))).toBe(finished.noMethod);
      });

      it("has its own words back with the first methods", () => {
        for (const away of [pick(opened, other), pick(opened, CONSENSUS)]) {
          expect(changeSteps(pick(away, method))).toBe(stored);
        }
        const savedBetween = openForEditing(pick(opened, other));
        expect(changeSteps(pick(savedBetween, method))).toBe(stored);
      });

      it("never replaces what the community wrote", () => {
        const own = `${stored} We read it aloud first.`;
        const theirs = createFlowStateFromPublishedRule({
          ...rule,
          document: JSON.parse(
            JSON.stringify(document).replaceAll(stored, own),
          ),
        }) as CreateFlowState;
        expect(changeSteps(theirs)).toBe(own);
        expect(changeSteps(pick(theirs, CONSENSUS))).toBe(own);
        expect(changeSteps(pick(theirs, other))).toBe(own);
      });

      it("prints today's words once the agreement is added again", () => {
        const changed = pick(opened, CONSENSUS);
        const { patch } = deselectMethodCard(
          changed,
          "decisionApproaches",
          CHANGING,
        );
        const without = { ...changed, ...patch };
        const again = draftMethodCardParts(
          openMethodCardWorkingCopy(without, "decisionApproaches", CHANGING),
        );
        const added = { ...without, ...commitMethodCard(without, again) };
        expect(changeSteps(added)).toBe(finished.noVote);
        expect(changeSteps(pick(added, method))).toBe(finished[branch]);
      });
    },
  );
});

describe("steps a writer cut down to the words of a printed branch", () => {
  const library = branches.sections.stepByStepInstructions;
  const without = (...starts: string[]) =>
    library
      .split(/(?<=\.) /)
      .filter((sentence) => !starts.some((start) => sentence.startsWith(start)))
      .join(" ");
  const VOTE_SENTENCES = [
    "Where that method",
    "At least half",
    "If we have two",
    "In a group of",
    "If a method has",
  ];
  const ADDED = "vote needs at least three quarters";

  it.each([
    [
      "every sentence about the method, with Majority rule",
      without(...VOTE_SENTENCES, "If our Rule"),
      finished.noVote,
      "majority-rule",
      finished.vote,
    ],
    [
      "the no-method sentence, with Consensus",
      without("If our Rule"),
      finished.either,
      "consensus-decision-making",
      finished.noVote,
    ],
  ])(
    "stay as written after deleting %s",
    (_name, own, sameWordsAs, method, printedBranch) => {
      expect(own).toBe(sameWordsAs);
      const state = withSteps(coop([method]), own);
      expect(changeSteps(state)).toBe(own);
      for (const [name, text] of Object.entries(finishedOutputs(state))) {
        expect(text.includes(ADDED), name).toBe(own.includes(ADDED));
      }

      const opened = openForEditing(state);
      expect(
        opened.decisionApproachDetailsById![CHANGING].stepByStepInstructions,
      ).toBe(own);
      expect(changeSteps(opened)).toBe(own);
      expect(changeSteps(openForEditing(opened))).toBe(own);
      // Untouched library text beside it still takes the branch.
      expect(changeSteps(coop([method]))).toBe(printedBranch);
    },
  );

  it("stay as written when the cut is made after the Rule was published", () => {
    const opened = openForEditing(coop(["majority-rule"]));
    const own = without(...VOTE_SENTENCES, "If our Rule");
    const edited = withSteps(opened, own);
    expect(changeSteps(edited)).toBe(own);
    expect(changeSteps(openForEditing(edited))).toBe(own);
  });

  it("stay as written in a published Rule that has no record of its wording", () => {
    const rule = published(coop(["majority-rule"]));
    const document = Object.fromEntries(
      Object.entries(rule.document as Record<string, unknown>).filter(
        ([key]) => key !== "decisionCardsWithLibrarySteps",
      ),
    );
    const opened = createFlowStateFromPublishedRule({
      ...rule,
      document,
    }) as CreateFlowState;
    opened.selectedDecisionApproachIds = [
      "consensus-decision-making",
      CHANGING,
    ];
    expect(changeSteps(opened)).toBe(finished.vote);
  });

  it("never show the record of where the words came from", () => {
    const state = coop(["majority-rule"]);
    expect(JSON.stringify(published(state).document)).toContain(
      "decisionCardsWithLibrarySteps",
    );
    for (const [name, text] of Object.entries(finishedOutputs(state))) {
      expect(text, name).not.toContain("decisionCardsWithLibrarySteps");
    }
  });
});
