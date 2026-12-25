import communicationMessages from "../../messages/en/create/customRule/communication.json";
import conflictManagementMessages from "../../messages/en/create/customRule/conflictManagement.json";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import membershipMessages from "../../messages/en/create/customRule/membership.json";
import { isEarlierAgreementText } from "./earlierLibraryWords";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";
import type {
  CommunicationMethodDetailEntry,
  ConflictManagementDetailEntry,
  CoreValueDetailEntry,
  CreateFlowState,
  DecisionApproachDetailEntry,
  MembershipMethodDetailEntry,
} from "../../app/(app)/create/types";

/**
 * Catalog copy for method/value sections. Generate draft inserts these into
 * empty creation-modal fields. Publish keeps blank parts blank — it does not
 * fill library text the pen holder never wrote.
 */
type CustomRuleMethodRow = {
  id: string;
  label: string;
  supportText?: string;
  sections?: Record<string, unknown>;
  writerNotes?: WriterNotes;
};

/** Help text by section key, shown while a card is filled and never published. */
export type WriterNotes = Partial<Record<string, string>>;

function readMethodsArray(source: unknown): CustomRuleMethodRow[] {
  if (!source || typeof source !== "object") return [];
  const methods = (source as { methods?: unknown }).methods;
  if (!Array.isArray(methods)) return [];
  const out: CustomRuleMethodRow[] = [];
  for (const raw of methods) {
    if (!raw || typeof raw !== "object") continue;
    const o = raw as Record<string, unknown>;
    if (typeof o.id !== "string" || typeof o.label !== "string") continue;
    out.push({
      id: o.id,
      label: o.label,
      supportText:
        typeof o.supportText === "string" ? o.supportText : undefined,
      sections:
        o.sections && typeof o.sections === "object"
          ? (o.sections as Record<string, unknown>)
          : undefined,
      writerNotes:
        o.writerNotes && typeof o.writerNotes === "object"
          ? (o.writerNotes as WriterNotes)
          : undefined,
    });
  }
  return out;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const v of value) {
    if (typeof v === "string") out.push(v);
  }
  return out;
}

function asNumberClamped(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return Math.round(value);
}

function findMethod(
  source: unknown,
  id: string,
): CustomRuleMethodRow | null {
  const rows = readMethodsArray(source);
  return rows.find((r) => r.id === id) ?? null;
}

const METHOD_CATALOG_BY_GROUP = {
  communication: communicationMessages,
  membership: membershipMessages,
  decisionApproaches: decisionApproachesMessages,
  conflictManagement: conflictManagementMessages,
};

export function writerNotesFor(
  groupKey: keyof typeof METHOD_CATALOG_BY_GROUP,
  id: string,
): WriterNotes | undefined {
  return findMethod(METHOD_CATALOG_BY_GROUP[groupKey], id)?.writerNotes;
}

export function methodSupportTextFor(
  groupKey: keyof typeof METHOD_CATALOG_BY_GROUP,
  id: string,
): string {
  return findMethod(METHOD_CATALOG_BY_GROUP[groupKey], id)?.supportText ?? "";
}

/** Also true for a Summary the library has changed since it was saved. */
export function isLibrarySummary(
  groupKey: keyof typeof METHOD_CATALOG_BY_GROUP,
  id: string,
  summary: string,
): boolean {
  return (
    summary === methodSupportTextFor(groupKey, id) ||
    isEarlierAgreementText(groupKey, id, "supportText", summary)
  );
}

/** Preset-default communication sections for a given method id. */
export function communicationPresetFor(
  id: string,
): CommunicationMethodDetailEntry {
  const method = findMethod(communicationMessages, id);
  const s = method?.sections ?? {};
  return {
    corePrinciple: asString(s.corePrinciple),
    logisticsAdmin: asString(s.logisticsAdmin),
    codeOfConduct: asString(s.codeOfConduct),
  };
}

export function emptyCommunicationDetails(): CommunicationMethodDetailEntry {
  return { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" };
}

export function membershipPresetFor(id: string): MembershipMethodDetailEntry {
  const method = findMethod(membershipMessages, id);
  const s = method?.sections ?? {};
  return {
    eligibility: asString(s.eligibility),
    joiningProcess: asString(s.joiningProcess),
    expectations: asString(s.expectations),
  };
}

export function emptyMembershipDetails(): MembershipMethodDetailEntry {
  return { eligibility: "", joiningProcess: "", expectations: "" };
}

export function decisionApproachPresetFor(
  id: string,
): DecisionApproachDetailEntry {
  const method = findMethod(decisionApproachesMessages, id);
  const s = method?.sections ?? {};
  const entry: DecisionApproachDetailEntry = {
    corePrinciple: asString(s.corePrinciple),
    applicableScope: asStringArray(s.applicableScope),
    selectedApplicableScope: [],
    stepByStepInstructions: asString(s.stepByStepInstructions),
    objectionsDeadlocks: asString(s.objectionsDeadlocks),
  };
  if (method && typeof s.consensusLevel === "number" && Number.isFinite(s.consensusLevel)) {
    entry.consensusLevel = asNumberClamped(s.consensusLevel, 0, 100, 0);
  }
  return entry;
}

/** Catalog scopes/consensus kept; text fields start empty for Generate draft. */
export function emptyDecisionApproachTextFields(
  preset: DecisionApproachDetailEntry,
): DecisionApproachDetailEntry {
  return {
    ...preset,
    corePrinciple: "",
    stepByStepInstructions: "",
    objectionsDeadlocks: "",
    applicableScope: [...preset.applicableScope],
    selectedApplicableScope: [...preset.selectedApplicableScope],
  };
}

export function emptyDecisionApproachDetails(): DecisionApproachDetailEntry {
  return {
    corePrinciple: "",
    applicableScope: [],
    selectedApplicableScope: [],
    stepByStepInstructions: "",
    objectionsDeadlocks: "",
  };
}

export function conflictManagementPresetFor(
  id: string,
): ConflictManagementDetailEntry {
  const method = findMethod(conflictManagementMessages, id);
  const s = method?.sections ?? {};
  return {
    corePrinciple: asString(s.corePrinciple),
    applicableScope: asStringArray(s.applicableScope),
    selectedApplicableScope: [],
    processProtocol: asString(s.processProtocol),
    restorationFallbacks: asString(s.restorationFallbacks),
  };
}

export function emptyConflictManagementDetails(): ConflictManagementDetailEntry {
  return {
    corePrinciple: "",
    applicableScope: [],
    selectedApplicableScope: [],
    processProtocol: "",
    restorationFallbacks: "",
  };
}

/**
 * Preset meaning/signals for a core value chip. Used by Generate draft and
 * by publish/display merge when the author has not saved an override.
 *
 * Lookup order:
 * 1. Numeric chip id → 1-based index into `coreValues.json` `values[]`
 *    (matches `CoreValuesSelectScreen` chip ids).
 * 2. Otherwise → empty (bespoke / template-derived chip with no preset).
 */
export function coreValuePresetFor(chipId: string): CoreValueDetailEntry {
  const values = (coreValuesMessages as { values?: unknown }).values;
  if (!Array.isArray(values)) return { meaning: "", signals: "" };
  for (const row of values) {
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    if (o.id !== chipId) continue;
    return {
      meaning: asString(o.meaning),
      signals: asString(o.signals),
    };
  }
  return { meaning: "", signals: "" };
}

/** Preset chip id for a core value label, or `null` when the label is bespoke. */
export function resolveCoreValueChipIdFromLabel(label: string): string | null {
  const t = label.trim();
  if (!t) return null;
  const values = (coreValuesMessages as { values?: unknown }).values;
  if (!Array.isArray(values)) return null;
  for (const row of values) {
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    if (typeof o.label === "string" && o.label.trim() === t && typeof o.id === "string") {
      return o.id;
    }
  }
  return null;
}

/** Match `coreValues.json` row by trimmed label (custom chip id / drift fallbacks). */
function coreValuePresetForLabel(label: string): CoreValueDetailEntry {
  const t = label.trim();
  if (!t) return { meaning: "", signals: "" };
  const values = (coreValuesMessages as { values?: unknown }).values;
  if (!Array.isArray(values)) return { meaning: "", signals: "" };
  for (const row of values) {
    if (typeof row === "string") {
      if (row.trim() === t) return { meaning: "", signals: "" };
      continue;
    }
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    if (typeof o.label === "string" && o.label.trim() === t) {
      return {
        meaning: asString(o.meaning),
        signals: asString(o.signals),
      };
    }
  }
  return { meaning: "", signals: "" };
}

/**
 * Generate draft and legacy placeholder replacement: saved copy wins when
 * non-empty; otherwise preset by chip id, then by label match.
 */
export function mergeCoreValueDetailWithPresets(
  chipId: string,
  label: string,
  saved: CoreValueDetailEntry | undefined,
): CoreValueDetailEntry {
  const savedMeaning =
    typeof saved?.meaning === "string" ? saved.meaning.trim() : "";
  const savedSignals =
    typeof saved?.signals === "string" ? saved.signals.trim() : "";
  const fromId = coreValuePresetFor(chipId);
  const fromLabel = coreValuePresetForLabel(label);
  return {
    meaning: savedMeaning || fromId.meaning || fromLabel.meaning,
    signals: savedSignals || fromId.signals || fromLabel.signals,
  };
}

/** Resolve method preset label by id for a given group (localized display). */
export function methodLabelFor(
  groupKey: TemplateFacetGroupKey,
  id: string,
): string {
  const source =
    groupKey === "communication"
      ? communicationMessages
      : groupKey === "membership"
        ? membershipMessages
        : groupKey === "decisionApproaches"
          ? decisionApproachesMessages
          : groupKey === "conflictManagement"
            ? conflictManagementMessages
            : null;
  if (!source) return "";
  const method = findMethod(source, id);
  return method?.label ?? "";
}

/** Label for publish / review: the community's own name, else the library's. */
export function publishedMethodDisplayLabel(
  groupKey: TemplateFacetGroupKey,
  id: string,
  customMeta?: CreateFlowState["customMethodCardMetaById"],
): string {
  return customMeta?.[id]?.label?.trim() || methodLabelFor(groupKey, id);
}
