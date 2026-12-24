import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import { parseDocumentSectionsForDisplay } from "./buildPublishPayload";
import { resolveMethodPresetIdFromLabel } from "./buildFinalReviewCategories";
import { withDecisionApproachKeyResourceScopes } from "./decisionApproachKeyResources";
import {
  emptyCommunicationDetails,
  emptyConflictManagementDetails,
  emptyDecisionApproachDetails,
  emptyMembershipDetails,
  resolveCoreValueChipIdFromLabel,
} from "./finalReviewChipPresets";
import { enrichDisplaySection } from "./publishedDocumentToDisplaySections";
import { templateCategoryToGroupKey } from "./templateReviewMapping";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";
import { RULE_SECTION_CATEGORY } from "./ruleSectionsFromMethodSelections";

type MethodGroupKey = Exclude<TemplateFacetGroupKey, "coreValues">;

/**
 * Every name a finished Rule has printed for each part, first part first.
 * Example Rules and Rules copied from them still carry the older names.
 */
const PART_NAMES_BY_GROUP: Record<MethodGroupKey, Record<string, string[]>> = {
  communication: {
    corePrinciple: ["Core principle and scope"],
    logisticsAdmin: ["How it works", "Logistics, admin and norms"],
    codeOfConduct: ["Norms", "Code of conduct"],
  },
  membership: {
    eligibility: ["Who it covers and why", "Eligibility and philosophy"],
    joiningProcess: ["How it works", "Joining process"],
    expectations: ["Expectations and limits", "Expectations and removal"],
  },
  decisionApproaches: {
    corePrinciple: ["Core principle"],
    applicableScope: ["Applicable scope", "Applies to"],
    stepByStepInstructions: ["Step-by-step instructions"],
    consensusLevel: ["Consensus level"],
    objectionsDeadlocks: ["Objections and deadlocks"],
  },
  conflictManagement: {
    corePrinciple: ["Core principle"],
    applicableScope: ["Applicable scope", "Applies to"],
    processProtocol: ["How it works", "Process protocol"],
    restorationFallbacks: [
      "Protections and fallbacks",
      "Restoration and fallbacks",
    ],
  },
};

const EMPTY_PARTS_BY_GROUP: Record<MethodGroupKey, () => object> = {
  communication: emptyCommunicationDetails,
  membership: emptyMembershipDetails,
  decisionApproaches: emptyDecisionApproachDetails,
  conflictManagement: emptyConflictManagementDetails,
};

function slugifyId(label: string): string {
  const base = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.length > 0 ? base : "custom-method";
}

function keyForLabel(label: string, groupKey: MethodGroupKey): string | null {
  const name = label.trim().toLowerCase().replaceAll("&", "and");
  for (const [key, names] of Object.entries(PART_NAMES_BY_GROUP[groupKey])) {
    if (names.some((known) => known.toLowerCase() === name)) return key;
  }
  return null;
}

function parseConsensusPercent(body: string): number | null {
  const m = body.trim().match(/^(\d+)\s*%?$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

const OFFERED_DECISION_SCOPES = new Set(
  withDecisionApproachKeyResourceScopes(
    decisionApproachesMessages.methods.flatMap(
      (method) => method.sections.applicableScope,
    ),
  ),
);

/**
 * Older decision cards list their scopes on one line with commas. A comma can
 * also belong to a community's own sentence, so the line is only split when it
 * names a scope the site offers.
 */
function scopesFromText(body: string, groupKey: MethodGroupKey): string[] {
  const items = (separator: string) =>
    body
      .split(separator)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  const lines = items("\n");
  if (groupKey !== "decisionApproaches" || lines.length !== 1) return lines;
  const parts = items(",");
  return parts.some((part) => OFFERED_DECISION_SCOPES.has(part))
    ? parts
    : lines;
}

function sectionsRecordFromEntry(
  entry: CommunityRuleSection["entries"][number],
  groupKey: MethodGroupKey,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...EMPTY_PARTS_BY_GROUP[groupKey]() };
  const withoutPart = [(entry.body ?? "").trim()];

  for (const block of entry.blocks ?? []) {
    const key = keyForLabel(block.label, groupKey);
    const body = block.body.trim();
    const percent =
      key === "consensusLevel" ? parseConsensusPercent(body) : null;
    if (percent !== null) {
      out.consensusLevel = percent;
    } else if (key === "applicableScope") {
      const scopes = scopesFromText(body, groupKey);
      out.applicableScope = scopes;
      out.selectedApplicableScope = scopes;
    } else if (key && key !== "consensusLevel") {
      out[key] = body;
    } else if (body) {
      withoutPart.push(`${block.label.trim()}\n${body}`);
    }
  }

  const firstPart = Object.keys(PART_NAMES_BY_GROUP[groupKey])[0];
  out[firstPart] = [out[firstPart], ...withoutPart]
    .filter(Boolean)
    .join("\n\n");
  return out;
}

function coreValuesFromValuesSection(
  section: CommunityRuleSection,
): Array<{ chipId: string; label: string; meaning: string; signals: string }> {
  const out: Array<{
    chipId: string;
    label: string;
    meaning: string;
    signals: string;
  }> = [];

  for (const entry of section.entries) {
    const label = entry.title.trim();
    if (!label) continue;
    const body = (entry.body ?? "").trim();
    const parts = body.length > 0 ? body.split(/\n\n+/) : [];
    const meaning = (parts[0] ?? "").trim();
    const signals = parts.slice(1).join("\n\n").trim();
    const chipId =
      resolveCoreValueChipIdFromLabel(label) ??
      `hydrated-${label.toLowerCase()}`;
    out.push({
      chipId,
      label,
      meaning,
      signals,
    });
  }

  return out;
}

type PublishedMethodRow = {
  id: string;
  label: string;
  sections: Record<string, unknown>;
};

function methodSelectionsFromDisplaySections(
  sections: CommunityRuleSection[],
): PublishedMethodSelections {
  const out: PublishedMethodSelections = {};

  const pushGroup = (
    key: keyof PublishedMethodSelections,
    groupKey: MethodGroupKey,
    section: CommunityRuleSection,
  ) => {
    const rows: PublishedMethodRow[] = [];
    for (const entry of section.entries) {
      const label = entry.title.trim();
      if (!label) continue;
      const id =
        resolveMethodPresetIdFromLabel(label, groupKey) ??
        `custom-${slugifyId(label)}`;
      rows.push({
        id,
        label,
        sections: sectionsRecordFromEntry(entry, groupKey),
      });
    }
    if (rows.length > 0) {
      switch (key) {
        case "communication":
          out.communication = rows as NonNullable<
            PublishedMethodSelections["communication"]
          >;
          break;
        case "membership":
          out.membership = rows as NonNullable<
            PublishedMethodSelections["membership"]
          >;
          break;
        case "decisionApproaches":
          out.decisionApproaches = rows as NonNullable<
            PublishedMethodSelections["decisionApproaches"]
          >;
          break;
        case "conflictManagement":
          out.conflictManagement = rows as NonNullable<
            PublishedMethodSelections["conflictManagement"]
          >;
          break;
        default:
          break;
      }
    }
  };

  for (const section of sections) {
    const groupKey = templateCategoryToGroupKey(section.categoryName);
    if (!groupKey || groupKey === "coreValues") continue;
    switch (groupKey) {
      case "communication":
        pushGroup("communication", groupKey, section);
        break;
      case "membership":
        pushGroup("membership", groupKey, section);
        break;
      case "decisionApproaches":
        pushGroup("decisionApproaches", groupKey, section);
        break;
      case "conflictManagement":
        pushGroup("conflictManagement", groupKey, section);
        break;
      default:
        break;
    }
  }

  return out;
}

function hasMethodSelections(ms: PublishedMethodSelections): boolean {
  return Boolean(
    ms.communication?.length ||
    ms.membership?.length ||
    ms.decisionApproaches?.length ||
    ms.conflictManagement?.length,
  );
}

/** Copies of example Rules were once stored with their cards but not the words. */
function withWordsFromText(
  stored: PublishedMethodSelections,
  fromText: PublishedMethodSelections,
): PublishedMethodSelections {
  const out: Record<string, unknown> = { ...stored };
  for (const groupKey of Object.keys(PART_NAMES_BY_GROUP) as MethodGroupKey[]) {
    const firstPart = Object.keys(PART_NAMES_BY_GROUP[groupKey])[0];
    const rows = stored[groupKey] as PublishedMethodRow[] | undefined;
    if (!Array.isArray(rows)) continue;
    const textRows = fromText[groupKey] as PublishedMethodRow[] | undefined;
    out[groupKey] = rows.map((row) => {
      if (row.sections && firstPart in row.sections) return row;
      const textRow = textRows?.find((text) => text.label === row.label);
      return textRow ? { ...row, sections: textRow.sections } : row;
    });
  }
  return out;
}

/**
 * Ensures a stored published `document` includes `methodSelections` and
 * `coreValues` derived from display `sections` when missing (e.g. use-case
 * template duplicates). Idempotent when the document is already normalized.
 */
export function normalizePublishedDocumentForEdit(
  document: unknown,
): Record<string, unknown> {
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    return {};
  }

  const doc = { ...(document as Record<string, unknown>) };
  const sections =
    parseDocumentSectionsForDisplay(doc).map(enrichDisplaySection);

  const existingMs = doc.methodSelections;
  const hasMs =
    existingMs &&
    typeof existingMs === "object" &&
    !Array.isArray(existingMs) &&
    hasMethodSelections(existingMs as PublishedMethodSelections);

  const existingCv = doc.coreValues;
  const hasCv = Array.isArray(existingCv) && existingCv.length > 0;

  if (!hasCv) {
    const valuesSection = sections.find(
      (s) =>
        s.categoryName === RULE_SECTION_CATEGORY.values ||
        templateCategoryToGroupKey(s.categoryName) === "coreValues",
    );
    if (valuesSection) {
      const coreValues = coreValuesFromValuesSection(valuesSection);
      if (coreValues.length > 0) {
        doc.coreValues = coreValues;
      }
    }
  }

  if (sections.length > 0) {
    const fromText = methodSelectionsFromDisplaySections(sections);
    if (hasMs) {
      doc.methodSelections = withWordsFromText(
        existingMs as PublishedMethodSelections,
        fromText,
      );
    } else if (hasMethodSelections(fromText)) {
      doc.methodSelections = fromText;
    }
  }

  if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
    doc.sections = sections;
  }

  return doc;
}
