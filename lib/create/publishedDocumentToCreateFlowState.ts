import type {
  CreateFlowMethodCardFacetSection,
  CreateFlowState,
} from "../../app/(app)/create/types";
import { withAgreementsKeptApart } from "./agreementsKeptApart";
import {
  CUSTOM_RULE_FACETS,
  PUBLISHED_CUSTOM_RULE_SELECTION_KEYS,
} from "./customRuleFacets";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import {
  cardsKeepingPrintedWords,
  withLibraryDecisionSteps,
  withLibraryMembershipSentences,
} from "./finishedCardWording";
import { tidyHowToSuggestChanges } from "./howToSuggestChanges";
import type { StoredLastPublishedRule } from "./lastPublishedRule";
import { publishedRuleVersion } from "./publishedRuleVersion";
import { normalizePublishedDocumentForEdit } from "./normalizePublishedDocumentForEdit";
import { methodLabelFor, methodSupportTextFor } from "./finalReviewChipPresets";
import { migrateSavedDeckIds, resolveMethodId } from "./idAliases";
import { PREVIEW_SURFACE_TINTS, readableSurfaceColor } from "./previewSurfaceColor";
import { DECK_IDS } from "./deckTypes";
import {
  withKeptLevelLine,
  withoutConsensusLevelLine,
} from "./ruleSectionsFromMethodSelections";
import { withoutExtraSections } from "./withoutExtraSections";

type StoredCardRow = { id: string; label: string; supportText?: string };

function customMethodCardMetaFromPublishedSelections(
  ms: PublishedMethodSelections,
  keepsWords: boolean,
): CreateFlowState["customMethodCardMetaById"] | undefined {
  const rows = DECK_IDS.flatMap((deck) =>
    ((ms[deck] ?? []) as StoredCardRow[]).flatMap((row) => {
      const id = typeof row.id === "string" ? row.id.trim() : "";
      const card = id ? resolveMethodId(deck, id) : null;
      return card ? [{ row, id, card }] : [];
    }),
  );
  // Several old cards can have become one. It takes the name of the card whose
  // words it takes, see `migrateSavedDeckIds`.
  const namedBy = new Map<string, (typeof rows)[number]>();
  for (const entry of rows) {
    const key = `${entry.card.deck}:${entry.card.id}`;
    const isOwnId = entry.card.id === entry.id;
    if (!namedBy.has(key) || (isOwnId && namedBy.get(key)!.id !== entry.id)) {
      namedBy.set(key, entry);
    }
  }
  const meta: NonNullable<CreateFlowState["customMethodCardMetaById"]> = {};
  for (const { row, id, card } of namedBy.values()) {
    const libraryLabel = methodLabelFor(card.deck, card.id);
    if (!keepsWords && libraryLabel && card.id !== id) continue;
    const label = typeof row.label === "string" ? row.label.trim() : "";
    if (!label) continue;
    const summary = typeof row.supportText === "string" ? row.supportText : "";
    // Rules published before the library changed its capitals.
    const keepsLibraryName = label.toLowerCase() === libraryLabel.toLowerCase();
    if (keepsLibraryName && !summary) continue;
    // One old id can stand in several decks, each with a name of its own.
    meta[card.id] = {
      label: keepsLibraryName ? libraryLabel : label,
      supportText: summary || methodSupportTextFor(card.deck, card.id),
    };
  }
  return Object.keys(meta).length > 0 ? meta : undefined;
}

/**
 * True when `patch` (from {@link createFlowStateFromPublishedRule}) expects
 * non-empty facet selections but `state` still has none for that facet.
 *
 * Used so `/create/edit-rule` hydration is not skipped after TopNav **Edit**
 * pre-clears `sections` (which made `sections?.length === 0` look like a
 * finished hydrate even though method ids were never merged).
 */
export function isPublishedRuleSelectionMissing(
  state: CreateFlowState,
  patch: Partial<CreateFlowState>,
): boolean {
  for (const k of PUBLISHED_CUSTOM_RULE_SELECTION_KEYS) {
    const desired = patch[k];
    if (!Array.isArray(desired) || desired.length === 0) continue;
    const actualRaw = state[k];
    const actual = Array.isArray(actualRaw) ? actualRaw : [];
    if (actual.length === 0) return true;
  }
  return false;
}

/**
 * True when published-rule hydration should run (or continue) — facet ids still
 * empty, or {@link createFlowStateFromPublishedRule} produced
 * `customMethodCardMetaById` for user-authored method UUIDs that `state` does
 * not have yet (final-review chips use meta + id when no preset label exists).
 *
 * Never for a draft that already carries this Rule's id: the id is only written
 * together with the whole Rule, so a part that is empty now was emptied by the
 * person editing, and hydrating again would undo their edit.
 */
export function isPublishedRuleHydratePatchIncomplete(
  state: CreateFlowState,
  patch: Partial<CreateFlowState>,
): boolean {
  const editingId = state.editingPublishedRuleId?.trim();
  if (editingId && editingId === patch.editingPublishedRuleId) return false;
  if (isPublishedRuleSelectionMissing(state, patch)) return true;
  const pm = patch.customMethodCardMetaById;
  if (!pm || Object.keys(pm).length === 0) return false;
  const sm = state.customMethodCardMetaById ?? {};
  for (const key of Object.keys(pm)) {
    if (!sm[key]) return true;
  }
  return false;
}

/**
 * Pin flags for method-card facets, as the footer's Confirm would have stored
 * them. They do not order the cards: a pick moves none on a deck.
 *
 * Caller should spread onto existing `methodSectionsPinCommitted` so unrelated facets stay
 * as-is (`{ ...prior, ...this }`).
 */
export function methodSectionsPinsForHydratedSelections(
  patch: Partial<CreateFlowState>,
): Partial<Record<CreateFlowMethodCardFacetSection, boolean>> {
  const out: Partial<Record<CreateFlowMethodCardFacetSection, boolean>> = {};
  for (const row of CUSTOM_RULE_FACETS) {
    if (row.kind !== "method" || row.apiMethodSectionId == null) continue;
    const sel = patch[row.selectedIdsStateKey];
    if (Array.isArray(sel) && sel.length > 0) {
      out[row.apiMethodSectionId] = true;
    }
  }
  return out;
}

/** @see {@link methodSectionsPinsForHydratedSelections} — published-rule hydrate naming. */
export function methodSectionsPinsFromPublishedHydratePatch(
  patch: Partial<CreateFlowState>,
): Partial<Record<CreateFlowMethodCardFacetSection, boolean>> {
  return methodSectionsPinsForHydratedSelections(patch);
}

/**
 * Rehydrate create-flow fields from a stored published rule so `/create/edit-rule`
 * can render final-review editors after refresh or when branching from completed.
 */
export function createFlowStateFromPublishedRule(
  rule: StoredLastPublishedRule,
): Partial<CreateFlowState> {
  return openPublishedRule(rule, true);
}

/**
 * What Edit gave before a finished Rule kept its printed words. Only for
 * telling what a person changed in a draft opened then.
 */
export function createFlowStateOpenedWithTodaysWords(
  rule: StoredLastPublishedRule,
): Partial<CreateFlowState> {
  return openPublishedRule(rule, false);
}

function openPublishedRule(
  rule: StoredLastPublishedRule,
  keepsWords: boolean,
): Partial<CreateFlowState> {
  // Before the ids move: an extra section already under the new id would win.
  const stored = withoutExtraSections(
    normalizePublishedDocumentForEdit(rule.document),
  );
  const doc = (
    keepsWords ? withAgreementsKeptApart(stored).document : stored
  ) as StoredLastPublishedRule["document"];
  const out: Partial<CreateFlowState> = {
    title: rule.title,
    editingPublishedRuleId: rule.id,
    editingRuleVersion: publishedRuleVersion(rule),
    // Written even when empty: without it a draft counts as opened earlier.
    ...(keepsWords ? { cardsKeepingStoredWords: {} } : {}),
  };
  const sum = typeof rule.summary === "string" ? rule.summary.trim() : "";
  if (sum.length > 0) {
    out.communityContext = sum;
    out.summary = sum;
  }

  const coreValues = doc.coreValues;
  if (Array.isArray(coreValues) && coreValues.length > 0) {
    const selectedCoreValueIds: string[] = [];
    const coreValuesChipsSnapshot: NonNullable<
      CreateFlowState["coreValuesChipsSnapshot"]
    > = [];
    const coreValueDetailsByChipId: NonNullable<
      CreateFlowState["coreValueDetailsByChipId"]
    > = {};

    for (const row of coreValues) {
      if (!row || typeof row !== "object") continue;
      const o = row as Record<string, unknown>;
      const chipIdRaw = typeof o.chipId === "string" ? o.chipId.trim() : "";
      const label = typeof o.label === "string" ? o.label.trim() : "";
      if (!label) continue;
      const chipId =
        chipIdRaw.length > 0 ? chipIdRaw : `hydrated-${label.toLowerCase()}`;
      selectedCoreValueIds.push(chipId);
      coreValuesChipsSnapshot.push({
        id: chipId,
        label,
        state: "selected",
      });
      coreValueDetailsByChipId[chipId] = {
        meaning: typeof o.meaning === "string" ? o.meaning : "",
        signals: typeof o.signals === "string" ? o.signals : "",
      };
    }
    out.selectedCoreValueIds = selectedCoreValueIds;
    out.coreValuesChipsSnapshot = coreValuesChipsSnapshot;
    out.coreValueDetailsByChipId = coreValueDetailsByChipId;
  }

  const avatarUrl =
    typeof doc.communityAvatarUrl === "string"
      ? doc.communityAvatarUrl.trim()
      : "";
  if (avatarUrl.length > 0) {
    out.communityAvatarUrl = avatarUrl;
  }
  out.previewSurfaceColor =
    readableSurfaceColor(doc.surfaceColor) ?? PREVIEW_SURFACE_TINTS[0];

  // Written even when empty: this is laid over a draft that may have its own.
  out.howToSuggestChanges =
    tidyHowToSuggestChanges(doc.howToSuggestChanges) || undefined;

  const blocksRaw = doc.customMethodCardFieldBlocksById;
  if (
    blocksRaw &&
    typeof blocksRaw === "object" &&
    !Array.isArray(blocksRaw)
  ) {
    out.customMethodCardFieldBlocksById =
      blocksRaw as NonNullable<CreateFlowState["customMethodCardFieldBlocksById"]>;
  }

  const msRaw = doc.methodSelections;
  if (!msRaw || typeof msRaw !== "object" || Array.isArray(msRaw)) {
    out.sections = [];
    return out;
  }
  const ms = msRaw as PublishedMethodSelections;

  if (Array.isArray(ms.communication) && ms.communication.length > 0) {
    out.selectedCommunicationMethodIds = ms.communication.map((x) => x.id);
    out.communicationMethodDetailsById = Object.fromEntries(
      ms.communication.map((x) => [x.id, x.sections]),
    );
  }
  if (Array.isArray(ms.membership) && ms.membership.length > 0) {
    out.selectedMembershipMethodIds = ms.membership.map((x) => x.id);
    out.membershipMethodDetailsById = Object.fromEntries(
      ms.membership.map((x) => [
        x.id,
        withLibraryMembershipSentences(x.id, x.sections, doc),
      ]),
    );
  }
  if (
    Array.isArray(ms.decisionApproaches) &&
    ms.decisionApproaches.length > 0
  ) {
    out.selectedDecisionApproachIds = ms.decisionApproaches.map((x) => x.id);
    out.decisionApproachDetailsById = Object.fromEntries(
      ms.decisionApproaches.map((x) => [
        x.id,
        withLibraryDecisionSteps(
          x.id,
          keepsWords
            ? withKeptLevelLine(
                {
                  storedId: x.id,
                  methodId:
                    resolveMethodId("decisionApproaches", x.id)?.id ?? x.id,
                },
                x.sections,
                out.customMethodCardFieldBlocksById?.[x.id],
              )
            : withoutConsensusLevelLine(x.sections),
          doc,
          !keepsWords,
        ),
      ]),
    );
  }
  if (
    Array.isArray(ms.conflictManagement) &&
    ms.conflictManagement.length > 0
  ) {
    out.selectedConflictManagementIds = ms.conflictManagement.map(
      (x) => x.id,
    );
    out.conflictManagementDetailsById = Object.fromEntries(
      ms.conflictManagement.map((x) => [x.id, x.sections]),
    );
  }

  const customMeta = customMethodCardMetaFromPublishedSelections(ms, keepsWords);
  if (customMeta) {
    out.customMethodCardMetaById = customMeta;
  }

  /** Drop template `sections` so final-review uses `methodSelections` / selected ids (edit path). */
  out.sections = [];
  const opened = migrateSavedDeckIds(out);
  return {
    ...opened,
    storedCardIds: CUSTOM_RULE_FACETS.flatMap(({ kind, selectionIds }) =>
      kind === "method" ? selectionIds(opened) : [],
    ),
    ...(keepsWords
      ? { cardsKeepingStoredWords: cardsKeepingPrintedWords(opened, doc) }
      : {}),
  };
}
