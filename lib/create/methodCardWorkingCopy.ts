import type {
  CommunicationMethodDetailEntry,
  ConflictManagementDetailEntry,
  CreateFlowState,
  DecisionApproachDetailEntry,
  MembershipMethodDetailEntry,
} from "../../app/(app)/create/types";
import {
  facetBlockHasContent,
  MAX_ADDED_PARTS,
  type CustomMethodCardFieldBlock,
} from "./customMethodCardFieldBlocks";
import {
  CUSTOM_RULE_FACET_BY_GROUP,
  isCatalogMethodCardId,
} from "./customRuleFacets";
import { omitIdFromStringRecord } from "./duplicateMethodCardModalDraft";
import {
  communicationPresetFor,
  conflictManagementPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
  methodLabelFor,
  methodSupportTextFor,
} from "./finalReviewChipPresets";
import { CONSENSUS_DEFAULT_LEVEL, stepsWithShare } from "./consensusShare";
import { withoutDecisionApproachKeyResourceLabels } from "./decisionApproachKeyResources";
import {
  earlierAgreementTexts,
  isEarlierAgreementText,
} from "./earlierLibraryWords";
import { finishedDecisionSteps } from "./finishedCardWording";
import { isLibrarySummary } from "./isLibrarySummary";
import { foldCopiedOwnParts } from "./methodCardOwnParts";
import {
  removeMethodCardFromFacetSelection,
  type MethodFacetGroupKey,
} from "./removeMethodCardFromFacetSelection";
import { reorderCustomMethodCardFieldBlocks } from "./reorderCustomMethodCardFieldBlocks";
import {
  isCardAtThreeQuarters,
  OWN_PART_LABELS,
  silenceCountsAsYes,
  withoutConsensusLevelLine,
} from "./ruleSectionsFromMethodSelections";

export type MethodCardDetails =
  | CommunicationMethodDetailEntry
  | MembershipMethodDetailEntry
  | DecisionApproachDetailEntry
  | ConflictManagementDetailEntry;

/**
 * One open card, apart from the Rule until it is committed. Every change
 * returns a new copy, so holding on to the one before is enough to undo it.
 */
export type MethodCardWorkingCopy = {
  readonly group: MethodFacetGroupKey;
  readonly cardId: string;
  readonly name: string;
  readonly summary: string;
  readonly details: MethodCardDetails;
  readonly addedParts: readonly CustomMethodCardFieldBlock[];
  readonly visitedPartIds: readonly string[];
};

/** Everything a deselected card held, so putting it back loses no words. */
export type RemovedMethodCard = {
  readonly group: MethodFacetGroupKey;
  readonly cardId: string;
  readonly index: number;
  readonly details?: MethodCardDetails;
  readonly meta?: { label: string; supportText: string };
  readonly addedParts?: CustomMethodCardFieldBlock[];
};

const PRESET_BY_GROUP: Record<
  MethodFacetGroupKey,
  (_cardId: string) => MethodCardDetails
> = {
  communication: communicationPresetFor,
  membership: membershipPresetFor,
  decisionApproaches: decisionApproachPresetFor,
  conflictManagement: conflictManagementPresetFor,
};

/** The editor lists the consensus level right after the scope; the Rule prints it later. */
const EDITOR_PART_ORDER: Record<MethodFacetGroupKey, readonly string[]> = {
  communication: Object.keys(OWN_PART_LABELS.communication),
  membership: Object.keys(OWN_PART_LABELS.membership),
  decisionApproaches: [
    "corePrinciple",
    "applicableScope",
    "consensusLevel",
    "stepByStepInstructions",
    "objectionsDeadlocks",
  ],
  conflictManagement: Object.keys(OWN_PART_LABELS.conflictManagement),
};

function facetRow(group: MethodFacetGroupKey) {
  const row = CUSTOM_RULE_FACET_BY_GROUP.get(group);
  if (!row) throw new Error(`methodCardWorkingCopy: unknown group ${group}`);
  return row;
}

function detailsRecord(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
): Record<string, MethodCardDetails> {
  return (state[facetRow(group).detailOverridesStateKey] ?? {}) as Record<
    string,
    MethodCardDetails
  >;
}

/** `undefined` when the card names no share at all, 0 when it was left without one. */
export function methodCardConsensusLevel({
  cardId,
  details,
}: Pick<MethodCardWorkingCopy, "cardId" | "details">): number | undefined {
  const saved =
    "consensusLevel" in details ? details.consensusLevel : undefined;
  // It names no number and passes when no one objects.
  if (silenceCountsAsYes(cardId)) return saved || 100;
  return (
    saved ??
    ("stepByStepInstructions" in details &&
    isCardAtThreeQuarters(cardId, details.stepByStepInstructions)
      ? CONSENSUS_DEFAULT_LEVEL
      : undefined)
  );
}

/** Scopes on offer but not ticked are not what the card says. */
function partValue(
  card: Pick<MethodCardWorkingCopy, "cardId" | "details">,
  partId: string,
): unknown {
  const { details } = card;
  if (partId === "applicableScope" && "selectedApplicableScope" in details) {
    return details.selectedApplicableScope;
  }
  if (partId === "consensusLevel") return methodCardConsensusLevel(card);
  return (details as unknown as Record<string, unknown>)[partId];
}

function valueHasContent(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "number";
}

/** A saved card with no scope of its own ticked prints them all, so it opens with them ticked. */
function withOwnScopeTicked(details: MethodCardDetails): MethodCardDetails {
  if (!("applicableScope" in details)) return details;
  const { applicableScope, selectedApplicableScope } = details;
  return withoutDecisionApproachKeyResourceLabels(selectedApplicableScope)
    .length > 0
    ? details
    : {
        ...details,
        selectedApplicableScope: [
          ...new Set([...applicableScope, ...selectedApplicableScope]),
        ],
      };
}

function withoutText(details: MethodCardDetails): MethodCardDetails {
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      typeof value === "string" ? "" : value,
    ]),
  ) as MethodCardDetails;
}

function libraryDetails(
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardDetails {
  return withOwnScopeTicked(PRESET_BY_GROUP[group](cardId));
}

/** A community's own card has only added parts, unless it began as a library card. */
function ownPartIds(copy: MethodCardWorkingCopy): readonly string[] {
  const order = EDITOR_PART_ORDER[copy.group];
  return isCatalogMethodCardId(copy.cardId) ||
    order.some((partId) => valueHasContent(partValue(copy, partId)))
    ? order
    : [];
}

export function methodCardPartIds(copy: MethodCardWorkingCopy): string[] {
  return [...ownPartIds(copy), ...copy.addedParts.map((part) => part.id)];
}

export function methodCardPartHasWords(
  copy: MethodCardWorkingCopy,
  partId: string,
): boolean {
  const added = copy.addedParts.find((part) => part.id === partId);
  return added
    ? facetBlockHasContent(added)
    : valueHasContent(partValue(copy, partId));
}

export function isMethodCardPartFinished(
  copy: MethodCardWorkingCopy,
  partId: string,
): boolean {
  return (
    copy.visitedPartIds.includes(partId) && methodCardPartHasWords(copy, partId)
  );
}

export function visitMethodCardPart(
  copy: MethodCardWorkingCopy,
  partId: string,
): MethodCardWorkingCopy {
  return copy.visitedPartIds.includes(partId)
    ? copy
    : { ...copy, visitedPartIds: [...copy.visitedPartIds, partId] };
}

function openCopy(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
  unsaved: MethodCardDetails,
): MethodCardWorkingCopy {
  const { details, addedParts } = foldCopiedOwnParts(
    OWN_PART_LABELS[group],
    detailsRecord(state, group)[cardId] ?? unsaved,
    state.customMethodCardFieldBlocksById?.[cardId],
  );
  const meta = state.customMethodCardMetaById?.[cardId];
  const copy: MethodCardWorkingCopy = {
    group,
    cardId,
    name: meta?.label ?? methodLabelFor(group, cardId),
    summary: meta?.supportText ?? methodSupportTextFor(group, cardId),
    details: withoutConsensusLevelLine(withOwnScopeTicked(details)),
    addedParts,
    visitedPartIds: [],
  };
  return facetRow(group).selectionIds(state).includes(cardId)
    ? {
        ...copy,
        visitedPartIds: methodCardPartIds(copy).filter((partId) =>
          methodCardPartHasWords(copy, partId),
        ),
      }
    : copy;
}

/**
 * A card as the Rule holds it. An old draft can name a card without its words,
 * and those print nothing, so they stay empty here.
 */
export function savedMethodCard(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardWorkingCopy {
  return openCopy(
    state,
    group,
    cardId,
    withoutText(PRESET_BY_GROUP[group](cardId)),
  );
}

/**
 * Opens a card that is in the Rule with its saved words, a library card that
 * is not with the library's words, and an unknown id as a new card of the
 * community's own.
 */
export function openMethodCardWorkingCopy(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardWorkingCopy {
  return facetRow(group).selectionIds(state).includes(cardId)
    ? savedMethodCard(state, group, cardId)
    : openCopy(state, group, cardId, PRESET_BY_GROUP[group](cardId));
}

/** A card that is not in the library has no sentence known to be its share. */
export function decisionStepsWithShare(
  cardId: string,
  steps: string,
  fromLevel: number,
  toLevel: number,
): string {
  if (!isCatalogMethodCardId(cardId)) return steps;
  const details = decisionApproachPresetFor(cardId);
  return stepsWithShare(steps, fromLevel, toLevel, {
    level: methodCardConsensusLevel({ cardId, details }) ?? 0,
    // A copied Rule can hold the text as it was printed, and an older draft
    // the library's earlier text.
    steps: [
      details.stepByStepInstructions,
      ...finishedDecisionSteps(cardId),
      ...earlierAgreementTexts(
        "decisionApproaches",
        cardId,
        "stepByStepInstructions",
      ),
    ],
  });
}

/** Leaves the card as it is once it holds as many parts as the server saves. */
export function addMethodCardPart(
  copy: MethodCardWorkingCopy,
  part: CustomMethodCardFieldBlock,
): MethodCardWorkingCopy {
  return copy.addedParts.length >= MAX_ADDED_PARTS
    ? copy
    : { ...copy, addedParts: [...copy.addedParts, part] };
}

/** Finds the part in the copy it is given, so a slow file upload keeps newer words. */
export function changeMethodCardPart(
  copy: MethodCardWorkingCopy,
  partId: string,
  change: (_part: CustomMethodCardFieldBlock) => CustomMethodCardFieldBlock,
): MethodCardWorkingCopy {
  return {
    ...copy,
    addedParts: copy.addedParts.map((part) =>
      part.id === partId ? change(part) : part,
    ),
  };
}

/** What a new percentage starts at; left there with no name, it says nothing. */
const NEW_PART_PERCENT = 50;

export function newMethodCardPart(
  kind: CustomMethodCardFieldBlock["kind"],
): CustomMethodCardFieldBlock {
  const base = { id: crypto.randomUUID(), blockTitle: "" };
  switch (kind) {
    case "text":
      return { ...base, kind, placeholderText: "" };
    case "badges":
      return { ...base, kind, options: [] };
    case "upload":
      return { ...base, kind };
    case "proportion":
      return { ...base, kind, defaultPercent: NEW_PART_PERCENT };
  }
}

export function isBlankMethodCardPart(
  part: CustomMethodCardFieldBlock,
): boolean {
  if (part.blockTitle.trim().length > 0) return false;
  return part.kind === "proportion"
    ? part.defaultPercent === NEW_PART_PERCENT
    : !facetBlockHasContent(part);
}

/**
 * A card the community wrote as one text: a name, that text and any sections
 * after it. The text has no title of its own, which is how it is told apart
 * from an older card made of titled sections.
 */
export function isMethodCardOneText(copy: MethodCardWorkingCopy): boolean {
  const [first] = copy.addedParts;
  return (
    ownPartIds(copy).length === 0 &&
    first?.kind === "text" &&
    first.blockTitle.trim() === ""
  );
}

export function removeMethodCardPart(
  copy: MethodCardWorkingCopy,
  partId: string,
): MethodCardWorkingCopy {
  return {
    ...copy,
    addedParts: copy.addedParts.filter((part) => part.id !== partId),
    visitedPartIds: copy.visitedPartIds.filter((id) => id !== partId),
  };
}

export function moveMethodCardPart(
  copy: MethodCardWorkingCopy,
  partId: string,
  by: -1 | 1,
): MethodCardWorkingCopy {
  const from = copy.addedParts.findIndex((part) => part.id === partId);
  return {
    ...copy,
    addedParts: reorderCustomMethodCardFieldBlocks(
      copy.addedParts,
      from,
      from + by,
    ),
  };
}

function contentKey(copy: MethodCardWorkingCopy): string {
  const { name, summary, addedParts } = copy;
  return JSON.stringify([
    name,
    summary,
    EDITOR_PART_ORDER[copy.group].map((id) => {
      const value = partValue(copy, id);
      return Array.isArray(value) ? [...value].sort() : value;
    }),
    addedParts,
  ]);
}

/** Opening a part is not a change; its words, name, summary or parts are. */
export function hasMethodCardChanged(
  opened: MethodCardWorkingCopy,
  copy: MethodCardWorkingCopy,
): boolean {
  return contentKey(opened) !== contentKey(copy);
}

/**
 * A library card's scope and level come with it, so they are not words the
 * community wrote. On a community's own card the summary line is.
 */
export function methodCardHasNoWords(copy: MethodCardWorkingCopy): boolean {
  if (!isCatalogMethodCardId(copy.cardId) && copy.summary.trim().length > 0) {
    return false;
  }
  return (
    !Object.values(copy.details).some(
      (value) => typeof value === "string" && valueHasContent(value),
    ) && !copy.addedParts.some(facetBlockHasContent)
  );
}

/** The library card with its stored text, for "go back to the library card". */
export function resetMethodCard(
  copy: MethodCardWorkingCopy,
): MethodCardWorkingCopy {
  if (!isCatalogMethodCardId(copy.cardId)) return copy;
  return {
    ...copy,
    name: methodLabelFor(copy.group, copy.cardId),
    summary: methodSupportTextFor(copy.group, copy.cardId),
    details: libraryDetails(copy.group, copy.cardId),
    addedParts: [],
  };
}

/** An empty part is a change: the library's words can come back into it. */
export function differsFromLibraryCard(copy: MethodCardWorkingCopy): boolean {
  if (!isCatalogMethodCardId(copy.cardId)) return false;
  const library = resetMethodCard(copy);
  // Untouched text the library has changed since is not the community's change.
  const untouched = Object.entries(library.details).filter(([field]) =>
    isEarlierAgreementText(
      copy.group,
      copy.cardId,
      field,
      partValue(copy, field),
    ),
  );
  return hasMethodCardChanged(library, {
    ...copy,
    summary: isLibrarySummary(copy.group, copy.cardId, copy.summary)
      ? library.summary
      : copy.summary,
    details: { ...copy.details, ...Object.fromEntries(untouched) },
  });
}

/**
 * Whether a section still says what the library wrote. Moving the consensus
 * level changes the number in the steps, not whose words they are.
 */
export function hasLibraryWords(
  copy: MethodCardWorkingCopy,
  partId: string,
): boolean {
  const { group, cardId } = copy;
  if (!isCatalogMethodCardId(cardId)) return false;
  const now = partValue(copy, partId);
  if (isEarlierAgreementText(group, cardId, partId, now)) return true;
  const library = resetMethodCard(copy);
  const words = partValue(library, partId);
  if (Array.isArray(now) && Array.isArray(words)) {
    return now.length === words.length && now.every((w) => words.includes(w));
  }
  if (now === words) return true;
  return (
    partId === "stepByStepInstructions" &&
    typeof now === "string" &&
    typeof words === "string" &&
    [words, ...finishedDecisionSteps(cardId)].some(
      (steps) =>
        now ===
        decisionStepsWithShare(
          cardId,
          steps,
          methodCardConsensusLevel(library) ?? 0,
          methodCardConsensusLevel(copy) ?? 0,
        ),
    )
  );
}

function withEntry<V>(
  record: Record<string, V> | undefined,
  id: string,
  value: V | undefined,
): Record<string, V> | undefined {
  return value === undefined
    ? omitIdFromStringRecord(record, id)
    : { ...(record ?? {}), [id]: value };
}

function cardPatch(
  state: CreateFlowState,
  card: Omit<RemovedMethodCard, "index">,
  selectedIds: string[],
): Partial<CreateFlowState> {
  const row = facetRow(card.group);
  return {
    [row.selectedIdsStateKey]: selectedIds,
    [row.detailOverridesStateKey]: withEntry(
      detailsRecord(state, card.group),
      card.cardId,
      card.details,
    ),
    customMethodCardMetaById: withEntry(
      state.customMethodCardMetaById,
      card.cardId,
      card.meta,
    ),
    customMethodCardFieldBlocksById: withEntry(
      state.customMethodCardFieldBlocksById,
      card.cardId,
      card.addedParts,
    ),
  };
}

/**
 * When only shared scope names are ticked, the Rule prints the card's other
 * scopes along with them, as old drafts expect. Scopes nobody ticked are left
 * out here, so what prints is what was ticked.
 */
function withoutUntickedScopes(copy: MethodCardWorkingCopy): MethodCardDetails {
  const { group, details } = copy;
  if (group !== "decisionApproaches" || !("applicableScope" in details)) {
    return details;
  }
  const { selectedApplicableScope } = details;
  return withoutDecisionApproachKeyResourceLabels(selectedApplicableScope)
    .length > 0
    ? details
    : { ...details, applicableScope: [...selectedApplicableScope] };
}

/** A card that is changed, or added again, no longer keeps the words it was stored with. */
function keepsStoredWords(
  state: CreateFlowState,
  copy: MethodCardWorkingCopy,
): boolean {
  const { group, cardId } = copy;
  return (
    facetRow(group).selectionIds(state).includes(cardId) &&
    !hasMethodCardChanged(openMethodCardWorkingCopy(state, group, cardId), copy)
  );
}

/** The copy leaves the line out, so it comes from the stored card. */
function withStoredLevelLine(
  state: CreateFlowState,
  { group, cardId }: MethodCardWorkingCopy,
  details: MethodCardDetails,
): MethodCardDetails {
  const stored = detailsRecord(state, group)[cardId];
  return stored &&
    "consensusLevelLine" in stored &&
    stored.consensusLevelLine !== undefined
    ? { ...details, consensusLevelLine: stored.consensusLevelLine }
    : details;
}

/** Saves the copy into the Rule. A card not picked yet joins at the end. */
export function commitMethodCard(
  state: CreateFlowState,
  copy: MethodCardWorkingCopy,
): Partial<CreateFlowState> {
  const { group, cardId, addedParts } = copy;
  const name = copy.name.trim();
  const summary = copy.summary.trim();
  const selectedIds = [...facetRow(group).selectionIds(state)];
  const keepsLibraryName =
    isCatalogMethodCardId(cardId) &&
    name === methodLabelFor(group, cardId) &&
    summary === methodSupportTextFor(group, cardId);
  const isKept = keepsStoredWords(state, copy);
  const details = withoutUntickedScopes(copy);
  const keeping = state.cardsKeepingStoredWords;
  return {
    ...cardPatch(
      state,
      {
        group,
        cardId,
        details: isKept ? withStoredLevelLine(state, copy, details) : details,
        meta: keepsLibraryName
          ? undefined
          : { label: name, supportText: summary },
        addedParts: addedParts.length > 0 ? [...addedParts] : undefined,
      },
      selectedIds.includes(cardId) ? selectedIds : [...selectedIds, cardId],
    ),
    ...(keeping?.[cardId] && !isKept
      ? { cardsKeepingStoredWords: { ...keeping, [cardId]: false } }
      : {}),
  };
}

export function deselectMethodCard(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): { patch: Partial<CreateFlowState>; removed: RemovedMethodCard | null } {
  const index = facetRow(group).selectionIds(state).indexOf(cardId);
  if (index === -1) return { patch: {}, removed: null };
  return {
    patch: removeMethodCardFromFacetSelection(state, group, cardId),
    removed: {
      group,
      cardId,
      index,
      details: detailsRecord(state, group)[cardId],
      meta: state.customMethodCardMetaById?.[cardId],
      addedParts: state.customMethodCardFieldBlocksById?.[cardId],
    },
  };
}

/** Undoes a Deselect. Cards picked or changed in between stay as they are. */
export function putBackMethodCard(
  state: CreateFlowState,
  removed: RemovedMethodCard,
): Partial<CreateFlowState> {
  const selectedIds = [...facetRow(removed.group).selectionIds(state)];
  if (selectedIds.includes(removed.cardId)) return {};
  selectedIds.splice(removed.index, 0, removed.cardId);
  return cardPatch(state, removed, selectedIds);
}
