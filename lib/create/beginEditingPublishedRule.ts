import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "./buildPublishPayload";
import {
  METHOD_FACET_API_SECTION_IDS,
  PUBLISHED_CUSTOM_RULE_SELECTION_KEYS,
} from "./customRuleFacets";
import { methodLabelFor } from "./finalReviewChipPresets";
import { createFlowStateHasAnswers, givenAnswers } from "./finishedAnswers";
import { withoutHowToSuggestChanges } from "./howToSuggestChanges";
import { isLibrarySummary } from "./isLibrarySummary";
import type { StoredLastPublishedRule } from "./lastPublishedRule";
import {
  createFlowStateFromPublishedRule,
  methodSectionsPinsFromPublishedHydratePatch,
} from "./publishedDocumentToCreateFlowState";
import {
  keepStoredTypeAndPlace,
  withoutPickedPlace,
} from "./publishedRuleAnalytics";
import {
  silenceCountsAsYes,
  withComparableLevelLines,
  withoutConsensusLevelLine,
} from "./ruleSectionsFromMethodSelections";
import { withoutExtraSections } from "./withoutExtraSections";

function sortedIds(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .filter((id): id is string => typeof id === "string")
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
    .sort()
    .join(",");
}

function trimmedText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const child = record[key];
      if (child === undefined) continue;
      out[key] = canonical(child);
    }
    return out;
  }
  return value;
}

/** Missing and empty objects are the same: the author has not written that copy. */
function sameCopy(a: unknown, b: unknown): boolean {
  const normalize = (value: unknown): unknown => {
    if (value == null) return null;
    if (
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value as object).length === 0
    ) {
      return null;
    }
    return value;
  };
  return (
    JSON.stringify(canonical(normalize(a))) ===
    JSON.stringify(canonical(normalize(b)))
  );
}

/** Printed values only: the page lists every value it offers beside them. */
function pickedValues(rows: unknown): unknown {
  if (!Array.isArray(rows)) return null;
  return rows
    .filter((row) => row?.state !== "unselected")
    .map((row) => `${row?.id}: ${trimmedText(row?.label)}`)
    .sort();
}

/**
 * Names and summaries the community wrote. A finished Rule does not hold the
 * library's own summary, so it comes back as today's, whatever the draft holds.
 */
function ownNamesAndSummaries(
  meta: CreateFlowState["customMethodCardMetaById"],
): unknown {
  return Object.fromEntries(
    Object.entries(meta ?? {}).flatMap(([id, { label, supportText }]) => {
      const deck = METHOD_FACET_API_SECTION_IDS.find((group) =>
        methodLabelFor(group, id),
      );
      if (!deck || !isLibrarySummary(deck, id, supportText)) {
        return [[id, { label, supportText }]];
      }
      return label === methodLabelFor(deck, id) ? [] : [[id, { label }]];
    }),
  );
}

/** On Lazy consensus no number and everyone are the same level. */
function comparableDetails(id: string, details: unknown): unknown {
  if (!silenceCountsAsYes(id) || !details || typeof details !== "object") {
    return details;
  }
  const { consensusLevel } = details as { consensusLevel?: unknown };
  return { ...details, consensusLevel: consensusLevel || 100 };
}

function comparableDocument(
  document: Record<string, unknown>,
): Record<string, unknown> {
  const withLines = withComparableLevelLines(
    withoutHowToSuggestChanges(withoutExtraSections(document)),
  );
  const selections = withLines.methodSelections as
    | Record<string, unknown>
    | null
    | undefined;
  const decisions = selections?.decisionApproaches;
  if (!Array.isArray(decisions)) return withLines;
  return {
    ...withLines,
    methodSelections: {
      ...selections,
      decisionApproaches: decisions.map((row) => ({
        ...row,
        sections: comparableDetails(row?.id, row?.sections),
      })),
    },
  };
}

const SELECTION_KEYS = new Set<PropertyKey>(
  PUBLISHED_CUSTOM_RULE_SELECTION_KEYS,
);

/** An answer without what the site changes on its own, such as the order of picks. */
function comparable(key: string, value: unknown): unknown {
  if (SELECTION_KEYS.has(key)) return sortedIds(value);
  if (key === "coreValuesChipsSnapshot") return pickedValues(value);
  if (key === "customMethodCardMetaById") {
    return ownNamesAndSummaries(
      value as CreateFlowState["customMethodCardMetaById"],
    );
  }
  if (key === "decisionApproachDetailsById") {
    return Object.fromEntries(
      Object.entries(
        (value ?? {}) as NonNullable<
          CreateFlowState["decisionApproachDetailsById"]
        >,
      ).map(([id, details]) => [
        id,
        comparableDetails(id, withoutConsensusLevelLine(details)),
      ]),
    );
  }
  return typeof value === "string" ? value.trim() : value;
}

/**
 * True when loading this finished Rule over `state` loses nothing. Answers the
 * Rule cannot bring back, such as the size or people not invited yet, make it
 * false as soon as they are given.
 */
export function createFlowStateMatchesPublishedRule(
  state: CreateFlowState,
  last: StoredLastPublishedRule,
): boolean {
  const given = givenAnswers(state);
  const restored = givenAnswers(createFlowStateFromPublishedRule(last));
  return Object.keys({ ...given, ...restored }).every((key) =>
    sameCopy(comparable(key, given[key]), comparable(key, restored[key])),
  );
}

/**
 * True when Finish would make this very Rule from `state`: it is the draft the
 * Rule came from, also with answers a Rule does not hold. A logo still staged
 * in the browser is not in `state`, so ask for that apart.
 */
export function publishedRuleWasMadeFrom(
  state: CreateFlowState,
  last: StoredLastPublishedRule,
): boolean {
  try {
    const made = buildPublishPayload(state);
    return (
      made.ok &&
      made.title === last.title.trim() &&
      trimmedText(made.summary) === trimmedText(last.summary) &&
      sameCopy(
        comparableDocument(made.document),
        comparableDocument(last.document),
      )
    );
  } catch {
    return false;
  }
}

/**
 * True when Edit would drop a different in-progress draft to load this
 * finished Rule. Empty state and a draft that already is this Rule do not
 * need a confirm. A draft that cannot be compared counts as different.
 */
export function publishedRuleEditWouldReplaceDraft(
  state: CreateFlowState,
  last: StoredLastPublishedRule,
): boolean {
  if (!createFlowStateHasAnswers(state)) return false;
  const editingId =
    typeof state.editingPublishedRuleId === "string"
      ? state.editingPublishedRuleId.trim()
      : "";
  if (editingId.length > 0 && editingId !== last.id) return true;
  try {
    return !createFlowStateMatchesPublishedRule(state, last);
  } catch {
    return true;
  }
}

/** Full wizard state for editing a finished Rule — not a merge onto another draft. */
export function createFlowStateForEditingPublishedRule(
  last: StoredLastPublishedRule,
): CreateFlowState {
  const patch = createFlowStateFromPublishedRule(last);
  return {
    ...patch,
    methodSectionsPinCommitted:
      methodSectionsPinsFromPublishedHydratePatch(patch),
  };
}

type SavedRuleContent = {
  summary?: string | null;
  document: unknown;
};

/**
 * False when a save changes nothing, or only the title. The edit flow rewrites
 * the document even when nobody touched it, so the save is also compared with
 * what that flow sends for the stored Rule. The color is left out, because a
 * photo gives a slightly different one in each browser. Anything that cannot be
 * compared is an edit.
 */
export function publishedRuleSaveIsEdit(
  stored: SavedRuleContent,
  saved: SavedRuleContent & { title: string },
): boolean {
  const content = ({ summary, document }: SavedRuleContent) => ({
    summary: trimmedText(summary),
    document:
      document && typeof document === "object"
        ? {
            ...comparableDocument(
              withoutPickedPlace(document) as Record<string, unknown>,
            ),
            surfaceColor: undefined,
          }
        : document,
  });
  if (sameCopy(content(stored), content(saved))) return false;
  try {
    const untouched = buildPublishPayload(
      createFlowStateFromPublishedRule({
        // Without an id the values would come back under today's names.
        id: "stored",
        title: saved.title,
        summary: stored.summary,
        document: stored.document as StoredLastPublishedRule["document"],
      }),
    );
    if (untouched.ok === false) return true;
    return !sameCopy(
      content({
        ...untouched,
        document: keepStoredTypeAndPlace(untouched.document, stored.document),
      }),
      content(saved),
    );
  } catch {
    return true;
  }
}

/**
 * True when saving this edit would change the finished Rule, its name included.
 * An edit that cannot be saved yet, or cannot be compared, counts as changed.
 */
export function ruleEditHasChanges(
  state: CreateFlowState,
  stored: StoredLastPublishedRule,
): boolean {
  try {
    const edit = buildPublishPayload(state);
    return (
      !edit.ok ||
      edit.title !== stored.title.trim() ||
      publishedRuleSaveIsEdit(stored, {
        ...edit,
        document: keepStoredTypeAndPlace(edit.document, stored.document),
      })
    );
  } catch {
    return true;
  }
}
