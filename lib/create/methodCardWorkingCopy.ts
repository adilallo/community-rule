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
import { foldCopiedOwnParts } from "./methodCardOwnParts";
import {
  removeMethodCardFromFacetSelection,
  type MethodFacetGroupKey,
} from "./removeMethodCardFromFacetSelection";
import { reorderCustomMethodCardFieldBlocks } from "./reorderCustomMethodCardFieldBlocks";
import { OWN_PART_LABELS } from "./ruleSectionsFromMethodSelections";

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

function partValue(details: MethodCardDetails, partId: string): unknown {
  return (details as unknown as Record<string, unknown>)[partId];
}

function valueHasContent(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "number";
}

function withOwnScopeTicked(details: MethodCardDetails): MethodCardDetails {
  if (!("applicableScope" in details)) return details;
  const { applicableScope, selectedApplicableScope } = details;
  return selectedApplicableScope.some((s) => applicableScope.includes(s))
    ? details
    : {
        ...details,
        selectedApplicableScope: [
          ...applicableScope,
          ...selectedApplicableScope,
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
    order.some((partId) => valueHasContent(partValue(copy.details, partId)))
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
    : valueHasContent(partValue(copy.details, partId));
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

/**
 * Opens a card that is in the Rule with its saved words, a library card that
 * is not with empty text, and an unknown id as a new card of the community's own.
 */
export function openMethodCardWorkingCopy(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  cardId: string,
): MethodCardWorkingCopy {
  const { details, addedParts } = foldCopiedOwnParts(
    OWN_PART_LABELS[group],
    detailsRecord(state, group)[cardId] ??
      withoutText(PRESET_BY_GROUP[group](cardId)),
    state.customMethodCardFieldBlocksById?.[cardId],
  );
  const meta = state.customMethodCardMetaById?.[cardId];
  const copy: MethodCardWorkingCopy = {
    group,
    cardId,
    name: meta?.label ?? methodLabelFor(group, cardId),
    summary: meta?.supportText ?? methodSupportTextFor(group, cardId),
    details: withOwnScopeTicked(details),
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

/** Puts the library's stored text into the empty parts, or into one of them. */
export function draftMethodCardParts(
  copy: MethodCardWorkingCopy,
  partId?: string,
): MethodCardWorkingCopy {
  const library = libraryDetails(copy.group, copy.cardId);
  const drafted = Object.fromEntries(
    EDITOR_PART_ORDER[copy.group]
      .filter((id) => partId === undefined || id === partId)
      .filter(
        (id) =>
          typeof partValue(library, id) === "string" &&
          !methodCardPartHasWords(copy, id),
      )
      .map((id) => [id, partValue(library, id)]),
  );
  return { ...copy, details: { ...copy.details, ...drafted } };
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
  const { name, summary, details, addedParts } = copy;
  return JSON.stringify([
    name,
    summary,
    EDITOR_PART_ORDER[copy.group].map((id) => partValue(details, id)),
    "selectedApplicableScope" in details
      ? [...details.selectedApplicableScope].sort()
      : [],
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

export function countEmptyMethodCardParts(copy: MethodCardWorkingCopy): number {
  return methodCardPartIds(copy).filter(
    (partId) => !methodCardPartHasWords(copy, partId),
  ).length;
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

/** Parts left empty are not changes: nothing in them differs from the library. */
export function differsFromLibraryCard(copy: MethodCardWorkingCopy): boolean {
  return (
    isCatalogMethodCardId(copy.cardId) &&
    hasMethodCardChanged(resetMethodCard(copy), draftMethodCardParts(copy))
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

/** Saves the copy into the Rule. A card not picked yet joins at the end. */
export function commitMethodCard(
  state: CreateFlowState,
  copy: MethodCardWorkingCopy,
): Partial<CreateFlowState> {
  const { group, cardId, name, summary, details, addedParts } = copy;
  const selectedIds = [...facetRow(group).selectionIds(state)];
  const keepsLibraryName =
    isCatalogMethodCardId(cardId) &&
    name === methodLabelFor(group, cardId) &&
    summary === methodSupportTextFor(group, cardId);
  return cardPatch(
    state,
    {
      group,
      cardId,
      details,
      meta: keepsLibraryName
        ? undefined
        : { label: name, supportText: summary },
      addedParts: addedParts.length > 0 ? [...addedParts] : undefined,
    },
    selectedIds.includes(cardId) ? selectedIds : [...selectedIds, cardId],
  );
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
