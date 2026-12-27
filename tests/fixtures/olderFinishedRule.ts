import type {
  CreateFlowState,
  DecisionApproachDetailEntry,
} from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  EARLIER_CHANGING_THIS_RULE_STEPS,
  type FinishedVariant,
} from "../../lib/create/earlierChangingThisRuleSteps";
import {
  communicationPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import { withoutLibraryWordingRecord } from "../../lib/create/finishedCardWording";
import { PREVIEW_SURFACE_TINTS } from "../../lib/create/previewSurfaceColor";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import libraryBeforePlainWords from "./libraryBeforePlainWords.json";

export type FinishedRule = {
  id: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
};

export const STEPS_RECORD = "decisionCardsWithLibrarySteps";

export const OPEN = "open-admission";
export const LEVELS = "volunteers-and-core-members";
export const CHANGING = "changing-this-rule";
export const MAJORITY = "majority-rule";
export const RECORDS = "shared-records";

export function pantryDraft(): CreateFlowState {
  return {
    title: "Fern Street Pantry",
    communityContext: "We share food on Fern Street.",
    previewSurfaceColor: PREVIEW_SURFACE_TINTS[1],
    selectedCommunicationMethodIds: [RECORDS],
    communicationMethodDetailsById: {
      [RECORDS]: communicationPresetFor(RECORDS),
    },
    selectedMembershipMethodIds: [OPEN, LEVELS],
    membershipMethodDetailsById: {
      [OPEN]: membershipPresetFor(OPEN),
      [LEVELS]: membershipPresetFor(LEVELS),
    },
    selectedDecisionApproachIds: [MAJORITY, CHANGING],
    decisionApproachDetailsById: {
      [MAJORITY]: decisionApproachPresetFor(MAJORITY),
      [CHANGING]: decisionApproachPresetFor(CHANGING),
    },
  };
}

/** What the editor sends when a draft is saved, as the server stores it. */
export function finishedRule(state: CreateFlowState): FinishedRule {
  const result = buildPublishPayload(state);
  if (result.ok === false) throw new Error(result.error);
  return JSON.parse(
    JSON.stringify({
      id: "rule-1",
      title: result.title,
      summary: result.summary ?? null,
      document: result.document,
    }),
  ) as FinishedRule;
}

export function withoutLibraryRecord(rule: FinishedRule): FinishedRule {
  return { ...rule, document: withoutLibraryWordingRecord(rule.document) };
}

export function changingSteps(rule: FinishedRule): string {
  const { decisionApproaches: rows } = rule.document.methodSelections as {
    decisionApproaches: { id: string; sections: DecisionApproachDetailEntry }[];
  };
  return rows.find(({ id }) => id === CHANGING)!.sections
    .stepByStepInstructions;
}

/** The same Rule finished when Changing this Rule still printed its whole text. */
export function olderFinishedRule(): FinishedRule {
  const settled = withoutLibraryRecord(finishedRule(pantryDraft()));
  const library = decisionApproachPresetFor(CHANGING).stepByStepInstructions;
  return JSON.parse(
    JSON.stringify(settled).replaceAll(
      JSON.stringify(changingSteps(settled)),
      () => JSON.stringify(library),
    ),
  ) as FinishedRule;
}

/** The same Rule finished on the day before the library's plain words. */
export function ruleBeforePlainWords(state: CreateFlowState): FinishedRule {
  const rule = finishedRule(state);
  const selections = rule.document.methodSelections as Record<
    string,
    { id: string; sections: Record<string, unknown> }[]
  >;
  const before = libraryBeforePlainWords as Record<
    string,
    Record<string, Record<string, unknown>>
  >;
  for (const [group, rows] of Object.entries(selections)) {
    for (const row of rows) {
      for (const part of Object.keys(row.sections)) {
        row.sections[part] =
          before[group]?.[row.id]?.[part] ?? row.sections[part];
      }
      delete row.sections.consensusLevelLine;
    }
  }
  return withStepsOf(rule, 0, changingVariant(finishedRule(state)));
}

export const LAZY = "lazy-consensus";
export const MODIFIED = "modified-consensus";
export const SPEEDS = "when-to-ask-the-group";

/** What printed under "Consensus level" before the lines were reworded. */
export const OLDER_LEVEL_LINES = {
  "Lazy consensus": "Every active member. Silence counts as consent.",
  "Modified consensus": "At least three quarters of those who vote",
};

/** Which of the four library texts the picked methods print. */
function changingVariant(rule: FinishedRule): FinishedVariant {
  const { finishedSections } = decisionApproaches.methods.find(
    ({ id }) => id === CHANGING,
  ) as {
    finishedSections: {
      stepByStepInstructions: Record<FinishedVariant, string>;
    };
  };
  const steps = changingSteps(rule);
  return Object.entries(finishedSections.stepByStepInstructions).find(
    ([, text]) => text === steps,
  )![0] as FinishedVariant;
}

function withStepsOf(
  rule: FinishedRule,
  generation: number,
  variant: FinishedVariant,
): FinishedRule {
  const { decisionApproaches: rows } = rule.document.methodSelections as {
    decisionApproaches: { id: string; sections: DecisionApproachDetailEntry }[];
  };
  for (const { id, sections } of rows) {
    if (id !== CHANGING) continue;
    sections.stepByStepInstructions =
      EARLIER_CHANGING_THIS_RULE_STEPS[generation].finished[variant];
  }
  return rule;
}

export function decisionsDraft(): CreateFlowState {
  const ids = [LAZY, MODIFIED, SPEEDS, CHANGING];
  return {
    ...pantryDraft(),
    selectedDecisionApproachIds: ids,
    decisionApproachDetailsById: Object.fromEntries(
      ids.map((id) => {
        const preset = decisionApproachPresetFor(id);
        // As the step stores an agreement that was added.
        return [
          id,
          { ...preset, selectedApplicableScope: preset.applicableScope },
        ];
      }),
    ),
  };
}

/**
 * The same Rule finished before the level lines, a card's name and the steps
 * of Changing this Rule were reworded. It has the record of library steps.
 */
export function olderDecisionsRule(generation: number): FinishedRule {
  const rule = finishedRule(decisionsDraft());
  withStepsOf(rule, generation, changingVariant(rule));
  const selections = rule.document.methodSelections as {
    decisionApproaches: {
      id: string;
      label: string;
      sections: DecisionApproachDetailEntry;
    }[];
  };
  for (const row of selections.decisionApproaches) {
    delete row.sections.consensusLevelLine;
    if (row.id === SPEEDS) {
      row.id = "decision-speeds";
      row.label = "Decision speeds";
    }
  }
  return rule;
}
