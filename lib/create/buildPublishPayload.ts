import type {
  CommunicationMethodDetailEntry,
  ConflictManagementDetailEntry,
  CreateFlowState,
  DecisionApproachDetailEntry,
  MembershipMethodDetailEntry,
} from "../../app/(app)/create/types";
import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { resolveMethodPresetIdFromLabel } from "./methodPresetFromLabel";
import { type CommunityPlace, placeOf } from "./communityPlace";
import { isCatalogMethodCardId } from "./customRuleFacets";
import {
  emptyCommunicationDetails,
  emptyConflictManagementDetails,
  emptyDecisionApproachDetails,
  emptyMembershipDetails,
  publishedMethodDisplayLabel,
} from "./finalReviewChipPresets";
import {
  isDocumentSection,
  PUBLISH_FALLBACK_OVERVIEW_CATEGORY,
} from "./documentSections";
import { tidyHowToSuggestChanges } from "./howToSuggestChanges";
import { isLibrarySummary } from "./isLibrarySummary";
import {
  hasEarlierPrintedSteps,
  hasLibraryDecisionSteps,
  hasLibraryMembershipSentences,
  libraryWordingRecord,
  withFinishedDecisionWording,
  withKeptDecisionWording,
  withFinishedMembershipWording,
} from "./finishedCardWording";
import { pickedCardIdsInDeckOrder } from "./methodCardDisplayOrder";
import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";
import {
  replaceMethodSectionsWithMethodSelections,
  withoutUnpublishedDecisionConsensus,
  withPrintedLevelLine,
} from "./ruleSectionsFromMethodSelections";
import { readableSurfaceColor } from "./previewSurfaceColor";
import { publishedRuleAnalyticsFromState } from "./publishedRuleAnalytics";
import { LAUNCH_SUPERMAJORITY_SHARE } from "./sharedTermsSection";
import { templateCategoryToGroupKey } from "./templateReviewMapping";
import { withoutExtraSections } from "./withoutExtraSections";

export { isDocumentEntry } from "./documentEntryGuards";

/** Narrow `CreateFlowState.sections` into Community Rule document sections. */
export function parseSectionsFromCreateFlowState(
  state: CreateFlowState,
): CommunityRuleSection[] {
  const raw = state.sections;
  if (!Array.isArray(raw)) return [];
  const out: CommunityRuleSection[] = [];
  for (const x of raw) {
    if (isDocumentSection(x)) out.push(x);
  }
  return out;
}

/** Core values selected in the flow with labels and detail text for the published document. */
export function buildCoreValuesForDocument(state: CreateFlowState): Array<{
  chipId: string;
  label: string;
  meaning: string;
  signals: string;
}> {
  const snap = state.coreValuesChipsSnapshot;
  const selected = new Set(state.selectedCoreValueIds ?? []);
  const details = state.coreValueDetailsByChipId ?? {};
  if (!snap?.length) return [];
  return snap
    .filter((r) => selected.has(r.id))
    .map((r) => {
      const saved = details[r.id];
      return {
        chipId: r.id,
        label: r.label,
        meaning: typeof saved?.meaning === "string" ? saved.meaning : "",
        signals: typeof saved?.signals === "string" ? saved.signals : "",
      };
    });
}

/**
 * Structured per-group method selections emitted into `document.methodSelections`
 * at publish time. Each entry carries the preset id (stable key), display
 * label, and the fully-resolved section payload (override on top of preset).
 * Empty groups are omitted so downstream readers can iterate just the set
 * the author actually picked.
 */
export type PublishedMethodSelections = {
  communication?: Array<{
    id: string;
    label: string;
    sections: CommunicationMethodDetailEntry;
    supportText?: string;
  }>;
  membership?: Array<{
    id: string;
    label: string;
    sections: MembershipMethodDetailEntry;
    supportText?: string;
  }>;
  decisionApproaches?: Array<{
    id: string;
    label: string;
    sections: DecisionApproachDetailEntry;
    supportText?: string;
  }>;
  conflictManagement?: Array<{
    id: string;
    label: string;
    sections: ConflictManagementDetailEntry;
    supportText?: string;
  }>;
};

export type BuildPublishPayloadResult =
  | {
      ok: true;
      title: string;
      summary?: string;
      document: Record<string, unknown>;
      /** Beside the document, so that no reader and no export receives it. */
      communityPlace?: CommunityPlace;
    }
  | { ok: false; error: string };

const FALLBACK_CATEGORY = PUBLISH_FALLBACK_OVERVIEW_CATEGORY;

const DEFAULT_FALLBACK_BODY =
  "This CommunityRule was created in the create flow. Add more detail in a future edit.";

export function buildPublishPayload(
  state: CreateFlowState,
): BuildPublishPayloadResult {
  const title = typeof state.title === "string" ? state.title.trim() : "";
  if (!title) {
    return { ok: false, error: "missingCommunityName" };
  }

  const firstNonEmpty = (...candidates: unknown[]): string | undefined => {
    for (const c of candidates) {
      if (typeof c !== "string") continue;
      const t = c.trim();
      if (t.length > 0) return t;
    }
    return undefined;
  };

  /** Community context wins over `summary` (template review no longer copies template description into `summary`). */
  let summary = firstNonEmpty(state.communityContext, state.summary);

  let sections = parseSectionsFromCreateFlowState(state);
  if (sections.length === 0) {
    const body = summary ?? DEFAULT_FALLBACK_BODY;
    sections = [
      {
        categoryName: FALLBACK_CATEGORY,
        entries: [{ title: "Community", body }],
      },
    ];
  }

  const coreValues = buildCoreValuesForDocument(state);
  if (coreValues.length > 0) {
    sections = sections.filter(
      (s) => templateCategoryToGroupKey(s.categoryName) !== "coreValues",
    );
  }

  const methodSelections = buildMethodSelectionsForDocument(state);

  if (hasAnyMethodSelection(methodSelections)) {
    sections = replaceMethodSectionsWithMethodSelections(
      sections,
      methodSelections,
      state.customMethodCardFieldBlocksById,
    );
  }

  const document: Record<string, unknown> = {
    sections,
    coreValues,
    supermajorityShare: LAUNCH_SUPERMAJORITY_SHARE,
  };
  if (hasAnyMethodSelection(methodSelections)) {
    document.methodSelections = methodSelections;
    Object.assign(
      document,
      libraryWordingRecord({
        decisionApproaches: (methodSelections.decisionApproaches ?? [])
          .map(({ id }) => id)
          .filter(
            (id) =>
              (state.cardsKeepingStoredWords?.[id]
                ? hasEarlierPrintedSteps
                : hasLibraryDecisionSteps)(
                id,
                state.decisionApproachDetailsById?.[id],
              ),
          ),
        membership: (methodSelections.membership ?? [])
          .map(({ id }) => id)
          .filter(
            (id) =>
              !state.cardsKeepingStoredWords?.[id] &&
              hasLibraryMembershipSentences(
                id,
                state.membershipMethodDetailsById?.[id],
              ),
          ),
      }),
    );
  }

  const avatar =
    typeof state.communityAvatarUrl === "string" &&
    state.communityAvatarUrl.trim().length > 0
      ? state.communityAvatarUrl.trim()
      : undefined;
  if (avatar) {
    document.communityAvatarUrl = avatar;
  }

  const surfaceColor = readableSurfaceColor(state.previewSurfaceColor);
  if (surfaceColor) {
    document.surfaceColor = surfaceColor;
  }

  const howToSuggestChanges = tidyHowToSuggestChanges(
    state.howToSuggestChanges,
  );
  if (howToSuggestChanges) {
    document.howToSuggestChanges = howToSuggestChanges;
  }

  const fieldBlocks = state.customMethodCardFieldBlocksById;
  if (fieldBlocks && Object.keys(fieldBlocks).length > 0) {
    document.customMethodCardFieldBlocksById = fieldBlocks;
  }

  const analytics = publishedRuleAnalyticsFromState(state);
  if (analytics.communityLocation) {
    document.communityLocation = analytics.communityLocation;
  }
  if (analytics.orgType) {
    document.orgType = analytics.orgType;
  }

  const communityPlace = placeOf(state);
  return {
    ok: true,
    title,
    ...(summary !== undefined ? { summary } : {}),
    document: withoutExtraSections(document),
    ...(communityPlace ? { communityPlace } : {}),
  };
}

function hasAnyMethodSelection(m: PublishedMethodSelections): boolean {
  return Boolean(
    m.communication?.length ||
      m.membership?.length ||
      m.decisionApproaches?.length ||
      m.conflictManagement?.length,
  );
}

function deriveMethodPresetIdsFromSections(
  sections: CommunityRuleSection[],
): {
  communication: string[];
  membership: string[];
  decisionApproaches: string[];
  conflictManagement: string[];
} {
  const out = {
    communication: [] as string[],
    membership: [] as string[],
    decisionApproaches: [] as string[],
    conflictManagement: [] as string[],
  };
  for (const s of sections) {
    const gk = templateCategoryToGroupKey(s.categoryName);
    if (!gk || gk === "coreValues") continue;
    const ids: string[] = [];
    for (const e of s.entries) {
      const title = typeof e.title === "string" ? e.title.trim() : "";
      if (title.length === 0) continue;
      const id = resolveMethodPresetIdFromLabel(title, gk);
      if (id) ids.push(id);
    }
    if (ids.length === 0) continue;
    switch (gk) {
      case "communication":
        out.communication = ids;
        break;
      case "membership":
        out.membership = ids;
        break;
      case "decisionApproaches":
        out.decisionApproaches = ids;
        break;
      case "conflictManagement":
        out.conflictManagement = ids;
        break;
      default:
        break;
    }
  }
  return out;
}

function pickMethodIds(
  fromState: string[],
  derived: string[],
): string[] {
  if (fromState.length > 0) return fromState;
  return derived;
}

/** The library's own summary is not printed, also when only the name changed. */
function publishedRowSupportText(
  groupKey: MethodFacetGroupKey,
  id: string,
  meta: CreateFlowState["customMethodCardMetaById"],
): string | undefined {
  const t = meta?.[id]?.supportText?.trim();
  return t && !isLibrarySummary(groupKey, id, t) ? t : undefined;
}

/**
 * Merge `selected*MethodIds` with any saved `{group}MethodDetailsById`
 * overrides authored on the final-review screen. Blank parts stay blank —
 * library presets are not filled in for text the pen holder never wrote.
 */
export function buildMethodSelectionsForDocument(
  state: CreateFlowState,
): PublishedMethodSelections {
  const derived = deriveMethodPresetIdsFromSections(
    parseSectionsFromCreateFlowState(state),
  );
  const out: PublishedMethodSelections = {};

  const commIds = pickMethodIds(
    pickedCardIdsInDeckOrder(state, "communication"),
    derived.communication,
  );
  if (commIds.length > 0) {
    out.communication = commIds.map((id) => {
      const override = state.communicationMethodDetailsById?.[id];
      const supportText = publishedRowSupportText(
        "communication",
        id,
        state.customMethodCardMetaById,
      );
      return {
        id,
        label: publishedMethodDisplayLabel(
          "communication",
          id,
          state.customMethodCardMetaById,
        ),
        sections: override ?? emptyCommunicationDetails(),
        ...(supportText ? { supportText } : {}),
      };
    });
  }

  const memIds = pickMethodIds(
    pickedCardIdsInDeckOrder(state, "membership"),
    derived.membership,
  );
  if (memIds.length > 0) {
    out.membership = memIds.map((id) => {
      const override = state.membershipMethodDetailsById?.[id];
      const supportText = publishedRowSupportText(
        "membership",
        id,
        state.customMethodCardMetaById,
      );
      return {
        id,
        label: publishedMethodDisplayLabel(
          "membership",
          id,
          state.customMethodCardMetaById,
        ),
        sections:
          override && state.cardsKeepingStoredWords?.[id]
            ? override
            : withFinishedMembershipWording(
                id,
                override ?? emptyMembershipDetails(),
                memIds,
              ),
        ...(supportText ? { supportText } : {}),
      };
    });
  }

  const daIds = pickMethodIds(
    pickedCardIdsInDeckOrder(state, "decisionApproaches"),
    derived.decisionApproaches,
  );
  if (daIds.length > 0) {
    out.decisionApproaches = daIds.map((id) => {
      const override = state.decisionApproachDetailsById?.[id];
      const savedBlocks = state.customMethodCardFieldBlocksById?.[id];
      const supportText = publishedRowSupportText(
        "decisionApproaches",
        id,
        state.customMethodCardMetaById,
      );
      return {
        id,
        label: publishedMethodDisplayLabel(
          "decisionApproaches",
          id,
          state.customMethodCardMetaById,
        ),
        sections: withPrintedLevelLine(
          id,
          withoutUnpublishedDecisionConsensus(
            {
              ...(state.cardsKeepingStoredWords?.[id]
                ? withKeptDecisionWording
                : withFinishedDecisionWording)(
                id,
                override ?? emptyDecisionApproachDetails(),
                daIds,
              ),
            },
            isCatalogMethodCardId(id) ? undefined : savedBlocks,
          ),
          savedBlocks,
        ) as DecisionApproachDetailEntry,
        ...(supportText ? { supportText } : {}),
      };
    });
  }

  const cmIds = pickMethodIds(
    pickedCardIdsInDeckOrder(state, "conflictManagement"),
    derived.conflictManagement,
  );
  if (cmIds.length > 0) {
    out.conflictManagement = cmIds.map((id) => {
      const override = state.conflictManagementDetailsById?.[id];
      const supportText = publishedRowSupportText(
        "conflictManagement",
        id,
        state.customMethodCardMetaById,
      );
      return {
        id,
        label: publishedMethodDisplayLabel(
          "conflictManagement",
          id,
          state.customMethodCardMetaById,
        ),
        sections: override ?? emptyConflictManagementDetails(),
        ...(supportText ? { supportText } : {}),
      };
    });
  }

  return out;
}
