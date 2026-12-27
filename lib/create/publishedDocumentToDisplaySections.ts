import type {
  CommunityRuleEntry,
  CommunityRuleSection,
} from "../../app/components/type/CommunityRule/CommunityRule.types";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import {
  PUBLISH_FALLBACK_OVERVIEW_CATEGORY,
  parseDocumentSectionsForDisplay,
} from "./documentSections";
import { idsThatTakeTheNewId, resolveCoreValueId } from "./idAliases";
import { resolveMethodPresetIdFromLabel } from "./methodPresetFromLabel";
import {
  communicationPresetFor,
  conflictManagementPresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
  mergeCoreValueDetailWithPresets,
} from "./finalReviewChipPresets";
import { isValueOwnSectionId } from "./methodCardWizardPrefill";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";
import {
  communityRuleEntryFromMethodChip,
  formatScopePayload,
  labeledBlocksFromCustomMethodCardFieldBlocks,
  nonEmptyTrimmed,
  sectionFromCommunication,
  sectionFromConflict,
  sectionFromDecision,
  sectionFromMembership,
} from "./ruleSectionsFromMethodSelections";
import { inValuesStepOrder } from "./savedCoreValues";
import {
  templateCategoryToGroupKey,
  type TemplateFacetGroupKey,
} from "./templateReviewMapping";

/** Legacy seed placeholder (removed from `prisma/seed.ts`); still hydrate older published rows. */
const TEMPLATE_COMPOSITION_SUGGESTED_BODY =
  "Suggested focus for this governance area. Replace with your own language in the create flow.";

/** No Rule prints this section; older stored documents may still hold it. */
const RETIRED_SHARED_TERMS_CATEGORY = "Shared terms";

const CAT_VALUES = RULE_SECTION_CATEGORY.values;
const CAT_COMMUNICATION = RULE_SECTION_CATEGORY.communication;
const CAT_MEMBERSHIP = RULE_SECTION_CATEGORY.membership;
const CAT_DECISION = RULE_SECTION_CATEGORY.decisionMaking;
const CAT_CONFLICT = RULE_SECTION_CATEGORY.conflictManagement;

const CANONICAL_DISPLAY_SECTION_ORDER = [
  CAT_VALUES,
  CAT_COMMUNICATION,
  CAT_MEMBERSHIP,
  CAT_DECISION,
  CAT_CONFLICT,
] as const;

const COMM_LABELS: Record<string, string> = {
  corePrinciple: "Core principle and scope",
  logisticsAdmin: "How it works",
  codeOfConduct: "Norms",
};

const MEM_LABELS: Record<string, string> = {
  eligibility: "Who it covers and why",
  joiningProcess: "How it works",
  expectations: "Expectations and limits",
};

const DEC_LABELS: Record<string, string> = {
  corePrinciple: "Core principle",
  applicableScope: "Applicable scope",
  stepByStepInstructions: "Step-by-step instructions",
  consensusLevel: "Consensus level",
  objectionsDeadlocks: "Objections and deadlocks",
};

const CM_LABELS: Record<string, string> = {
  corePrinciple: "Core principle",
  applicableScope: "Applicable scope",
  processProtocol: "How it works",
  restorationFallbacks: "Protections and fallbacks",
};

function needsPlaceholderPresetEnrichment(entry: CommunityRuleEntry): boolean {
  if (entry.blocks && entry.blocks.length > 0) return false;
  const b = (entry.body ?? "").trim();
  return b === TEMPLATE_COMPOSITION_SUGGESTED_BODY;
}

function presetRecordForMethodGroup(
  groupKey: Exclude<TemplateFacetGroupKey, "coreValues">,
  id: string,
): Record<string, unknown> {
  switch (groupKey) {
    case "communication":
      return { ...communicationPresetFor(id) } as Record<string, unknown>;
    case "membership":
      return { ...membershipPresetFor(id) } as Record<string, unknown>;
    case "decisionApproaches":
      return { ...decisionApproachPresetFor(id) } as Record<string, unknown>;
    case "conflictManagement":
      return { ...conflictManagementPresetFor(id) } as Record<string, unknown>;
  }
}

function enrichMethodEntryIfPlaceholder(
  entry: CommunityRuleEntry,
  categoryName: string,
): CommunityRuleEntry {
  const groupKey = templateCategoryToGroupKey(categoryName);
  if (!groupKey || groupKey === "coreValues") return entry;
  if (!needsPlaceholderPresetEnrichment(entry)) return entry;
  const id = resolveMethodPresetIdFromLabel(entry.title, groupKey);
  if (!id) return entry;
  const record = presetRecordForMethodGroup(groupKey, id);
  const merged: Record<string, unknown> = { ...record };
  if (groupKey === "decisionApproaches" || groupKey === "conflictManagement") {
    const scope =
      formatScopePayload(merged.selectedApplicableScope) ??
      formatScopePayload(merged.applicableScope);
    if (scope) merged.applicableScope = scope;
    delete merged.selectedApplicableScope;
  }
  const labelByKey =
    groupKey === "communication"
      ? COMM_LABELS
      : groupKey === "membership"
        ? MEM_LABELS
        : groupKey === "decisionApproaches"
          ? DEC_LABELS
          : CM_LABELS;
  const options =
    groupKey === "decisionApproaches"
      ? { consensusLevelKey: "consensusLevel" as const }
      : undefined;
  const enriched = communityRuleEntryFromMethodChip(
    entry.title,
    merged,
    labelByKey,
    options,
  );
  return enriched ?? entry;
}

function valueEntry(
  title: string,
  meaning: string,
  signals: string,
  addedSections: CustomMethodCardFieldBlock[] = [],
): CommunityRuleEntry {
  const blocks = labeledBlocksFromCustomMethodCardFieldBlocks(addedSections);
  if (signals.length > 0) {
    blocks.unshift({
      label: coreValuesMessages.detailModal.signalsLabel,
      body: signals,
    });
  }
  return { title, body: meaning, ...(blocks.length > 0 ? { blocks } : {}) };
}

function enrichCoreValueEntryIfPlaceholder(
  entry: CommunityRuleEntry,
): CommunityRuleEntry {
  if (!needsPlaceholderPresetEnrichment(entry)) return entry;
  const merged = mergeCoreValueDetailWithPresets("", entry.title, {
    meaning: "",
    signals: "",
  });
  const meaning = (merged.meaning ?? "").trim();
  const signals = (merged.signals ?? "").trim();
  if (meaning.length === 0 && signals.length === 0) return entry;
  return valueEntry(entry.title, meaning, signals);
}

export function enrichDisplaySection(section: CommunityRuleSection): CommunityRuleSection {
  const groupKey = templateCategoryToGroupKey(section.categoryName);
  if (groupKey === "coreValues") {
    return {
      ...section,
      entries: section.entries.map(enrichCoreValueEntryIfPlaceholder),
    };
  }
  return {
    ...section,
    entries: section.entries.map((e) =>
      enrichMethodEntryIfPlaceholder(e, section.categoryName),
    ),
  };
}

function sortSectionsCanonical(
  sections: CommunityRuleSection[],
): CommunityRuleSection[] {
  const order = CANONICAL_DISPLAY_SECTION_ORDER as readonly string[];
  const rank = (name: string): number => {
    const i = order.indexOf(name);
    return i === -1 ? order.length : i;
  };
  return [...sections].sort((a, b) => {
    const d = rank(a.categoryName) - rank(b.categoryName);
    if (d !== 0) return d;
    return a.categoryName.localeCompare(b.categoryName);
  });
}

function sectionFromStoredCoreValues(
  raw: unknown,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const values: Array<{ id: string; label: string; entry: CommunityRuleEntry }> =
    [];
  // Any other value becomes the community's own once the Rule is saved again,
  // and would then change its place.
  const libraryIds = idsThatTakeTheNewId(
    raw.map((row) => nonEmptyTrimmed(row?.chipId) ?? ""),
    resolveCoreValueId,
  );
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    const label = nonEmptyTrimmed(o.label);
    if (!label) continue;
    const id = nonEmptyTrimmed(o.chipId) ?? "";
    const meaning =
      typeof o.meaning === "string" ? o.meaning.trim() : "";
    const signals =
      typeof o.signals === "string" ? o.signals.trim() : "";
    const savedBlocks =
      typeof o.chipId === "string"
        ? customFieldBlocksById?.[o.chipId]
        : undefined;
    values.push({
      id: (libraryIds.has(id) && resolveCoreValueId(id)) || "",
      label,
      entry: valueEntry(
        label,
        meaning,
        signals,
        // Customize saves meaning and signals here too, so they would print twice.
        savedBlocks?.filter((block) => !isValueOwnSectionId(block.id)),
      ),
    });
  }
  if (values.length === 0) return null;
  return {
    categoryName: CAT_VALUES,
    entries: inValuesStepOrder(values).map(({ entry }) => entry),
  };
}

function parseMethodSelectionsLoose(
  document: Record<string, unknown>,
): PublishedMethodSelections | null {
  const ms = document.methodSelections;
  if (!ms || typeof ms !== "object" || Array.isArray(ms)) return null;
  return ms as PublishedMethodSelections;
}

function parseCustomFieldBlocksByIdLoose(
  document: Record<string, unknown>,
): Record<string, CustomMethodCardFieldBlock[]> | undefined {
  const raw = document.customMethodCardFieldBlocksById;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  return raw as Record<string, CustomMethodCardFieldBlock[]>;
}

/**
 * Full `CommunityRule` sections for a published `document` JSON blob: validated
 * `document.sections` plus synthesized categories from `document.coreValues` and
 * `document.methodSelections` when those categories are not already present.
 * **Overview** sections (see `PUBLISH_FALLBACK_OVERVIEW_CATEGORY` in `documentSections`) from the publish fallback are dropped so the lockup
 * header is the only intro; a core value's meaning is its **body** and its signals are a
 * labeled block under it, followed by one for each section added to it.
 */
export function parsePublishedDocumentForCommunityRuleDisplay(
  document: unknown,
): CommunityRuleSection[] {
  if (!document || typeof document !== "object") return [];
  const doc = document as Record<string, unknown>;

  const hasPublishedCoreValues =
    Array.isArray(doc.coreValues) && doc.coreValues.length > 0;

  const base = parseDocumentSectionsForDisplay(doc).filter(
    (s) =>
      s.categoryName !== PUBLISH_FALLBACK_OVERVIEW_CATEGORY &&
      s.categoryName !== RETIRED_SHARED_TERMS_CATEGORY &&
      !(hasPublishedCoreValues && s.categoryName === CAT_VALUES),
  );
  const seen = new Set(base.map((s) => s.categoryName));

  const extra: CommunityRuleSection[] = [];

  const customFieldBlocksById = parseCustomFieldBlocksByIdLoose(doc);
  const valuesSection = sectionFromStoredCoreValues(
    doc.coreValues,
    customFieldBlocksById,
  );
  if (valuesSection && !seen.has(valuesSection.categoryName)) {
    extra.push(valuesSection);
    seen.add(valuesSection.categoryName);
  }

  let displaySections = [...base, ...extra];

  const methodSelections = parseMethodSelectionsLoose(doc);
  if (methodSelections) {
    /**
     * `document.sections` can lag `document.methodSelections` (e.g. API responses
     * or older rows). Do not skip merging when the category already exists —
     * that hid user-authored method cards on `/create/completed`.
     */
    const replaceCategory = (fresh: CommunityRuleSection | null) => {
      if (!fresh) return;
      displaySections = displaySections.filter(
        (s) => s.categoryName !== fresh.categoryName,
      );
      displaySections.push(fresh);
    };
    replaceCategory(
      sectionFromCommunication(
        methodSelections.communication ?? [],
        customFieldBlocksById,
      ),
    );
    replaceCategory(
      sectionFromMembership(
        methodSelections.membership ?? [],
        customFieldBlocksById,
      ),
    );
    replaceCategory(
      sectionFromDecision(
        methodSelections.decisionApproaches ?? [],
        customFieldBlocksById,
      ),
    );
    replaceCategory(
      sectionFromConflict(
        methodSelections.conflictManagement ?? [],
        customFieldBlocksById,
      ),
    );
  }

  return sortSectionsCanonical(displaySections.map(enrichDisplaySection));
}
