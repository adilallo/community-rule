import {
  CARD_VISIT_KEY,
  draftCopyNow,
  draftSession,
  type DraftCopy,
} from "../../../../lib/create/draftAccount";
import type { CommunityCardPart } from "../screens/review/CommunityCard";
import type { CreateFlowState, CreateFlowStep } from "../types";

/** The answers each step asks for. Back puts exactly these back. */
const ANSWERS_BY_STEP = {
  "community-upload": [
    "communityAvatarUrl",
    "communityAvatarFileName",
    "previewSurfaceColor",
  ],
  "community-name": ["title"],
  "community-context": ["communityContext"],
  "community-place": ["communityLocation", "communityPlace"],
  "community-structure": [
    "selectedOrganizationTypeIds",
    "selectedScaleIds",
    "selectedMaturityIds",
    "communityStructureChipSnapshots",
  ],
  "community-size": ["selectedCommunitySizeIds"],
  "setup-questions": ["setupTraits"],
} as const satisfies Partial<
  Record<CreateFlowStep, readonly (keyof CreateFlowState)[]>
>;

export type CommunityCardStep = keyof typeof ANSWERS_BY_STEP;

/** Used when the step was not opened from the card itself, but by a link to it. */
const FIRST_PART_BY_STEP: Record<CommunityCardStep, CommunityCardPart> = {
  "community-upload": "logo",
  "community-name": "name",
  "community-context": "description",
  "community-place": "place",
  "community-structure": "kind",
  "community-size": "size",
  "setup-questions": "setup",
};

export function isCommunityCardStep(
  step: CreateFlowStep | null,
): step is CommunityCardStep {
  return step !== null && step in ANSWERS_BY_STEP;
}

/** The step that first asked for a part of the card. */
export function communityCardStepFor(
  part: CommunityCardPart,
): CommunityCardStep {
  switch (part.split(":")[0]) {
    case "logo":
      return "community-upload";
    case "name":
      return "community-name";
    case "description":
      return "community-context";
    case "place":
      return "community-place";
    case "size":
      return "community-size";
    case "setup":
      return "setup-questions";
    default:
      return "community-structure";
  }
}

export interface CommunityCardVisit {
  step: CommunityCardStep;
  /** The pencil or chip that was pressed. */
  part: CommunityCardPart;
  before: Partial<CreateFlowState>;
}

/** `undefined` until this page load has read what an earlier one stored. */
let current: CommunityCardVisit | null | undefined;
let currentCopy: DraftCopy = "";
let returnedPart: CommunityCardPart | null = null;

/** Call as a pencil or chip is pressed, before any answer can change. */
export function startCommunityCardVisit(
  step: CommunityCardStep,
  state: CreateFlowState,
  part: CommunityCardPart = FIRST_PART_BY_STEP[step],
): void {
  currentCopy = draftCopyNow();
  current = {
    step,
    part,
    before: Object.fromEntries(
      ANSWERS_BY_STEP[step].map((field) => [field, state[field]]),
    ),
  };
  storeCurrentVisit();
}

function storeCurrentVisit(): void {
  try {
    draftSession.setItem(CARD_VISIT_KEY, JSON.stringify(current));
  } catch {
    // Storage blocked or full: Back still works until the page reloads.
  }
}

/** For an answer given earlier that arrives while its step is open. */
export function addToCommunityCardVisitBefore(
  step: CommunityCardStep,
  answers: Partial<CreateFlowState>,
): void {
  const visit = readCommunityCardVisit();
  if (visit?.step !== step) return;
  Object.assign(visit.before, answers);
  storeCurrentVisit();
}

export function readCommunityCardVisit(): CommunityCardVisit | null {
  if (current !== undefined && currentCopy === draftCopyNow()) return current;
  currentCopy = draftCopyNow();
  current = null;
  try {
    const stored = JSON.parse(
      draftSession.getItem(CARD_VISIT_KEY) ?? "null",
    ) as CommunityCardVisit | null;
    if (stored?.before && isCommunityCardStep(stored.step)) current = stored;
  } catch {
    // Blocked storage or an unreadable record: nothing to put back.
  }
  return current;
}

export function forgetCommunityCardVisit(): void {
  current = null;
  currentCopy = draftCopyNow();
  try {
    draftSession.removeItem(CARD_VISIT_KEY);
  } catch {
    // Storage blocked: nothing was written either.
  }
}

/** Ends the visit and leaves word for the card about where focus belongs. */
export function endCommunityCardVisit(step: CommunityCardStep): void {
  const visit = readCommunityCardVisit();
  returnedPart = visit?.step === step ? visit.part : FIRST_PART_BY_STEP[step];
  forgetCommunityCardVisit();
}

export function takeReturnedCommunityCardPart(): CommunityCardPart | null {
  const part = returnedPart;
  returnedPart = null;
  return part;
}

export function withAnswersFromBefore(
  state: CreateFlowState,
  { step, before }: CommunityCardVisit,
): CreateFlowState {
  const next: CreateFlowState = { ...state };
  for (const field of ANSWERS_BY_STEP[step]) delete next[field];
  return Object.assign(
    next,
    Object.fromEntries(
      Object.entries(before).filter(([, value]) => value !== undefined),
    ),
  );
}
