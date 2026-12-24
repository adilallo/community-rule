import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import type { CommunityRuleLabeledBlock } from "../../app/components/type/CommunityRule/CommunityRule.types";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import { parseDocumentSectionsForDisplay } from "./buildPublishPayload";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import { CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS } from "./customMethodCardWizardConstants";
import {
  readPrintedConsensusLevel,
  wizardUploadDisplaysAsImage,
} from "./ruleSectionsFromMethodSelections";
import { resolveMethodPresetIdFromLabel } from "./buildFinalReviewCategories";
import { resolveCoreValueChipIdFromLabel } from "./finalReviewChipPresets";
import { templateCategoryToGroupKey } from "./templateReviewMapping";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";
import { RULE_SECTION_CATEGORY } from "./ruleSectionsFromMethodSelections";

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

type MethodGroupKey = Exclude<TemplateFacetGroupKey, "coreValues">;

const LABELS_BY_GROUP: Record<MethodGroupKey, Record<string, string>> = {
  communication: COMM_LABELS,
  membership: MEM_LABELS,
  decisionApproaches: DEC_LABELS,
  conflictManagement: CM_LABELS,
};

/**
 * What finished Rules called the same parts before the decks were remade.
 * Only names the app itself printed: a guessed one would put a community's
 * words under a heading that says something else.
 */
const OLDER_LABELS_BY_GROUP: Record<MethodGroupKey, Record<string, string>> = {
  communication: {
    logisticsAdmin: "Logistics, Admin & Norms",
    codeOfConduct: "Code of Conduct",
  },
  membership: {
    eligibility: "Eligibility & Philosophy",
    joiningProcess: "Joining Process",
    expectations: "Expectations & Removal",
  },
  decisionApproaches: {},
  conflictManagement: {
    processProtocol: "Process Protocol",
    restorationFallbacks: "Restoration & Fallbacks",
  },
};

const CATEGORY_BY_GROUP: Record<MethodGroupKey, string> = {
  communication: RULE_SECTION_CATEGORY.communication,
  membership: RULE_SECTION_CATEGORY.membership,
  decisionApproaches: RULE_SECTION_CATEGORY.decisionMaking,
  conflictManagement: RULE_SECTION_CATEGORY.conflictManagement,
};

/** The server refuses a draft with a longer card id. Leaves room for a number. */
const MAX_ID_CHARS = 70;

function slugifyId(label: string): string {
  const base = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.length > 0 ? base : "custom-method";
}

function comparableLabel(label: string): string {
  return label.trim().toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ");
}

function keyForLabel(label: string, groupKey: MethodGroupKey): string | null {
  const wanted = comparableLabel(label);
  for (const labelByKey of [
    LABELS_BY_GROUP[groupKey],
    OLDER_LABELS_BY_GROUP[groupKey],
  ]) {
    for (const [key, name] of Object.entries(labelByKey)) {
      if (comparableLabel(name) === wanted) return key;
    }
  }
  return null;
}

function methodGroupKeyForSection(
  section: CommunityRuleSection,
): MethodGroupKey | null {
  const groupKey = templateCategoryToGroupKey(section.categoryName);
  return groupKey === "coreValues" ? null : groupKey;
}

/** A draft that leaves one of these out is refused by the server. */
function emptyParts(groupKey: MethodGroupKey): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(LABELS_BY_GROUP[groupKey])) {
    if (key === "applicableScope") {
      out.applicableScope = [];
      out.selectedApplicableScope = [];
    } else if (key !== "consensusLevel") {
      out[key] = "";
    }
  }
  return out;
}

function hasOwnWords(sections: Record<string, unknown>): boolean {
  return Object.values(sections).some(
    (value) =>
      (typeof value === "string" || Array.isArray(value)) && value.length > 0,
  );
}

/**
 * Scopes print one to a line, so only a line break separates two of them.
 * A comma belongs to the sentence it stands in.
 */
function scopesFromText(body: string, groupKey: MethodGroupKey): string[] {
  const lines = body.split("\n");
  // A blank or repeated line is not printed again from a list of scopes.
  const isList =
    groupKey === "decisionApproaches" &&
    lines.every((line) => line.trim()) &&
    new Set(lines).size === lines.length;
  return isList ? lines : [body];
}

function addedPartsFromBlock(
  block: CommunityRuleLabeledBlock,
): CustomMethodCardFieldBlock[] {
  const body = block.body.trim();
  const url = block.imageUrl ?? block.fileUrl;
  const text = {
    kind: "text",
    id: "",
    blockTitle: block.label,
    placeholderText: body,
  } as const;
  if (!url) return [text];
  const upload = {
    kind: "upload",
    id: "",
    blockTitle: block.label,
    assetUrl: url,
  } as const;
  if (!block.imageUrl) return [{ ...upload, fileName: body || url }];
  // The page shows a picture only when a file ending says it is one.
  const picture = wizardUploadDisplaysAsImage(null, url)
    ? upload
    : { ...upload, fileName: "image.png" };
  return body ? [picture, text] : [picture];
}

type CardFromText = {
  sections: Record<string, unknown>;
  supportText?: string;
  addedParts: CustomMethodCardFieldBlock[];
};

/**
 * Reads one printed card back. Whatever is not plainly one of the card's own
 * parts stays as an added part, because words left out here are gone at the
 * next finish without anyone being told.
 */
function cardFromEntry(
  entry: CommunityRuleSection["entries"][number],
  groupKey: MethodGroupKey,
  methodId: string,
  isLibraryCard: boolean,
): CardFromText {
  const sections = emptyParts(groupKey);
  const filled = new Set<string>();
  const added: CommunityRuleLabeledBlock[] = [];
  let level: { block: CommunityRuleLabeledBlock; place: number } | null = null;

  for (const block of entry.blocks ?? []) {
    const key = keyForLabel(block.label, groupKey);
    const body = block.body.trim();
    if (!key || filled.has(key) || block.imageUrl || block.fileUrl) {
      added.push(block);
      continue;
    }
    if (!body) continue;
    if (key === "consensusLevel") {
      const read = readPrintedConsensusLevel(body, methodId);
      if (!read) {
        added.push(block);
        continue;
      }
      if (read.level !== undefined) {
        sections.consensusLevel = read.level;
        level = { block, place: added.length };
      }
    } else if (key === "applicableScope") {
      sections.applicableScope = scopesFromText(body, groupKey);
      sections.selectedApplicableScope = sections.applicableScope;
    } else {
      sections[key] = body;
    }
    filled.add(key);
  }

  const intro = (entry.body ?? "").trim();
  const hasIntroOfItsOwn =
    !isLibraryCard &&
    filled.size + added.length > 0 &&
    intro.length <= CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS;
  if (intro && !hasIntroOfItsOwn) {
    const [firstPart] = Object.keys(LABELS_BY_GROUP[groupKey]);
    sections[firstPart] = [intro, sections[firstPart]]
      .filter(Boolean)
      .join("\n\n");
  }

  // A community's own card prints its number only beside words in its own parts
  // and with no added part, see `withoutUnpublishedDecisionConsensus`.
  if (level && !isLibraryCard && (added.length > 0 || !hasOwnWords(sections))) {
    delete sections.consensusLevel;
    added.splice(level.place, 0, level.block);
  }

  return {
    sections,
    ...(intro && hasIntroOfItsOwn ? { supportText: intro } : {}),
    addedParts: added
      .flatMap(addedPartsFromBlock)
      .map((part, index) => ({ ...part, id: `added-${index + 1}` })),
  };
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
  supportText?: string;
};

/**
 * Added parts are stored by card id for all four decks together, so two cards
 * with one title need an id each or they would share their parts.
 */
function unusedCardId(title: string, taken: ReadonlySet<string>): string {
  const base = `custom-${slugifyId(title)}`.slice(0, MAX_ID_CHARS);
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

function cardsFromDisplaySections(sections: CommunityRuleSection[]): {
  methodSelections: PublishedMethodSelections;
  addedPartsById: Record<string, CustomMethodCardFieldBlock[]>;
} {
  const rowsByGroup: Partial<Record<MethodGroupKey, PublishedMethodRow[]>> = {};
  const addedPartsById: Record<string, CustomMethodCardFieldBlock[]> = {};
  const taken = new Set<string>();

  for (const section of sections) {
    const groupKey = methodGroupKeyForSection(section);
    if (!groupKey) continue;
    for (const entry of section.entries) {
      const label = entry.title.trim();
      if (!label) continue;
      const libraryId = resolveMethodPresetIdFromLabel(label, groupKey);
      const isLibraryCard = libraryId !== null && !taken.has(libraryId);
      const id = isLibraryCard ? libraryId : unusedCardId(label, taken);
      taken.add(id);
      const { addedParts, ...card } = cardFromEntry(
        entry,
        groupKey,
        id,
        isLibraryCard,
      );
      (rowsByGroup[groupKey] ??= []).push({ id, label, ...card });
      if (addedParts.length > 0) addedPartsById[id] = addedParts;
    }
  }

  return {
    methodSelections: rowsByGroup as PublishedMethodSelections,
    addedPartsById,
  };
}

/**
 * The page swaps a stored section for its cards only when both have the same
 * name. "Decision-Making" would stay beside "Decision-making".
 */
function withTodaysCategoryNames(
  sections: CommunityRuleSection[],
): CommunityRuleSection[] {
  return sections.map((section) => {
    const groupKey = methodGroupKeyForSection(section);
    return groupKey
      ? { ...section, categoryName: CATEGORY_BY_GROUP[groupKey] }
      : section;
  });
}

function hasMethodSelections(ms: PublishedMethodSelections): boolean {
  return Boolean(
    ms.communication?.length ||
      ms.membership?.length ||
      ms.decisionApproaches?.length ||
      ms.conflictManagement?.length,
  );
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
  const sections = parseDocumentSectionsForDisplay(doc);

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

  if (!hasMs && sections.length > 0) {
    const { methodSelections, addedPartsById } =
      cardsFromDisplaySections(sections);
    if (hasMethodSelections(methodSelections)) {
      doc.methodSelections = methodSelections;
      doc.sections = withTodaysCategoryNames(sections);
      if (Object.keys(addedPartsById).length > 0) {
        doc.customMethodCardFieldBlocksById = {
          ...(doc.customMethodCardFieldBlocksById as
            | Record<string, CustomMethodCardFieldBlock[]>
            | undefined),
          ...addedPartsById,
        };
      }
    }
  }

  if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
    doc.sections = sections;
  }

  return doc;
}
