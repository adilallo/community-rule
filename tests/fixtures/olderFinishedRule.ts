import type {
  CreateFlowState,
  DecisionApproachDetailEntry,
  MembershipMethodDetailEntry,
} from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import {
  communicationPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
} from "../../lib/create/finalReviewChipPresets";
import { withoutLibraryWordingRecord } from "../../lib/create/finishedCardWording";
import { PREVIEW_SURFACE_TINTS } from "../../lib/create/previewSurfaceColor";

export type FinishedRule = {
  id: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
};

export const SENTENCES_RECORD = "membershipCardsWithLibrarySentences";
export const STEPS_RECORD = "decisionCardsWithLibrarySteps";

/** Open admission asks about levels, Changing this Rule about the method. */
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

function sectionsOf<T>(rule: FinishedRule, group: string, id: string): T {
  const rows = rule.document.methodSelections as Record<
    string,
    { id: string; sections: T }[]
  >;
  return rows[group].find((row) => row.id === id)!.sections;
}

export function membershipSections(rule: FinishedRule, id: string) {
  return sectionsOf<MembershipMethodDetailEntry>(rule, "membership", id);
}

export function whoCanJoin(rule: FinishedRule): string {
  return membershipSections(rule, OPEN).eligibility;
}

export function changingSteps(rule: FinishedRule): string {
  return sectionsOf<DecisionApproachDetailEntry>(
    rule,
    "decisionApproaches",
    CHANGING,
  ).stepByStepInstructions;
}

/** The same Rule finished when open sentences were still printed as they stand. */
export function olderFinishedRule(): FinishedRule {
  const settled = withoutLibraryRecord(finishedRule(pantryDraft()));
  const texts = [
    [
      changingSteps(settled),
      decisionApproachPresetFor(CHANGING).stepByStepInstructions,
    ],
    ...[OPEN, LEVELS].flatMap((id) => {
      const library = membershipPresetFor(id);
      return Object.entries(membershipSections(settled, id)).map(
        ([part, text]) => [
          text,
          library[part as keyof MembershipMethodDetailEntry],
        ],
      );
    }),
  ];
  return JSON.parse(
    texts.reduce(
      (json, [printed, library]) =>
        json.replaceAll(JSON.stringify(printed), () => JSON.stringify(library)),
      JSON.stringify(settled),
    ),
  ) as FinishedRule;
}
