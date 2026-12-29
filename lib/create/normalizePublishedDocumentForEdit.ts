import type {
  CommunityRuleLabeledBlock,
  CommunityRuleSection,
} from "../../app/components/type/CommunityRule/CommunityRule.types";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import { parseDocumentSectionsForDisplay } from "./documentSections";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import { CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS } from "./customMethodCardWizardConstants";
import {
  UNNAMED_PICTURE,
  isCardAtThreeQuarters,
  readPrintedConsensusLevel,
  wizardUploadDisplaysAsImage,
  withPrintedLevelLine,
} from "./ruleSectionsFromMethodSelections";
import { resolveMethodPresetIdFromLabel } from "./methodPresetFromLabel";
import { withDecisionApproachKeyResourceScopes } from "./decisionApproachKeyResources";
import {
  emptyCommunicationDetails,
  emptyConflictManagementDetails,
  emptyDecisionApproachDetails,
  emptyMembershipDetails,
  resolveCoreValueChipIdFromLabel,
} from "./finalReviewChipPresets";
import { isLibrarySummary } from "./isLibrarySummary";
import { enrichDisplaySection } from "./publishedDocumentToDisplaySections";
import { templateCategoryToGroupKey } from "./templateReviewMapping";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";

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

function keyForLabel(label: string, groupKey: MethodGroupKey): string | null {
  const name = label
    .trim()
    .toLowerCase()
    .replaceAll("&", "and")
    .replace(/\s+/g, " ");
  for (const [key, names] of Object.entries(PART_NAMES_BY_GROUP[groupKey])) {
    if (names.some((known) => known.toLowerCase() === name)) return key;
  }
  return null;
}

function methodGroupKeyForSection(
  section: CommunityRuleSection,
): MethodGroupKey | null {
  const groupKey = templateCategoryToGroupKey(section.categoryName);
  return groupKey === "coreValues" ? null : groupKey;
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
    body.split(separator).map((item) => item.trim());
  const lines = items("\n");
  // A list of scopes would not print a blank or repeated line again.
  if (lines.includes("") || new Set(lines).size < lines.length) return [body];
  if (groupKey !== "decisionApproaches" || lines.length !== 1) return lines;
  const parts = items(",").filter((item) => item.length > 0);
  return parts.some((part) => OFFERED_DECISION_SCOPES.has(part))
    ? parts
    : lines;
}

function hasOwnWords(sections: Record<string, unknown>): boolean {
  return Object.values(sections).some(
    (value) =>
      (typeof value === "string" || Array.isArray(value)) && value.length > 0,
  );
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
    : { ...upload, fileName: UNNAMED_PICTURE };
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
  const sections: Record<string, unknown> = {
    ...EMPTY_PARTS_BY_GROUP[groupKey](),
  };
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
      if (read.level !== undefined) sections.consensusLevel = read.level;
      level = { block, place: added.length };
    } else if (key === "applicableScope") {
      sections.applicableScope = scopesFromText(body, groupKey);
      sections.selectedApplicableScope = sections.applicableScope;
    } else {
      sections[key] = body;
    }
    filled.add(key);
  }

  const intro = (entry.body ?? "").trim();
  // The library's own summary never prints, see `publishedRowSupportText`.
  const isSummary =
    (filled.size > 0 || (!isLibraryCard && added.length > 0)) &&
    intro.length <= CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS &&
    !isLibrarySummary(groupKey, methodId, intro);
  if (intro && !isSummary) {
    if (filled.size === 0) {
      added.unshift({ label: "", body: intro });
    } else {
      // Added parts print after the card's own, so this one goes in the first.
      const [firstPart] = Object.keys(PART_NAMES_BY_GROUP[groupKey]);
      sections[firstPart] = [intro, sections[firstPart]]
        .filter(Boolean)
        .join("\n\n");
    }
  }

  // A community's own card prints its number only beside words in its own parts
  // and with no added part, see `withoutUnpublishedDecisionConsensus`. A library
  // card that stores no number prints the line only while its steps name it.
  const printsLevelAgain = isLibraryCard
    ? "consensusLevel" in sections ||
      isCardAtThreeQuarters(methodId, sections.stepByStepInstructions)
    : added.length === 0 && hasOwnWords(sections);
  if (level && !printsLevelAgain) {
    delete sections.consensusLevel;
    added.splice(level.place, 0, level.block);
  }

  const addedParts = added
    .flatMap(addedPartsFromBlock)
    .map((part, index) => ({ ...part, id: `added-${index + 1}` }));
  return {
    sections:
      level && printsLevelAgain
        ? withPrintedLevelLine(
            methodId,
            { ...sections, consensusLevelLine: level.block.body.trim() },
            addedParts,
          )
        : sections,
    ...(intro && isSummary ? { supportText: intro } : {}),
    addedParts,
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
    const meaning = (entry.body ?? "").trim();
    const signals =
      entry.blocks
        ?.find(
          (block) =>
            block.label === coreValuesMessages.detailModal.signalsLabel,
        )
        ?.body.trim() ?? "";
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
export function unusedCardId(
  title: string,
  taken: ReadonlySet<string>,
): string {
  const base = `custom-${slugifyId(title)}`.slice(0, MAX_ID_CHARS);
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

type CardsFromText = {
  methodSelections: PublishedMethodSelections;
  addedPartsById: Record<string, CustomMethodCardFieldBlock[]>;
};

function cardsFromDisplaySections(
  sections: CommunityRuleSection[],
): CardsFromText {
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

/** Copies of example Rules were once stored with their cards but not the words. */
function withWordsFromText(
  stored: PublishedMethodSelections,
  fromText: CardsFromText,
): CardsFromText {
  const methodSelections: Record<string, unknown> = { ...stored };
  const addedPartsById: Record<string, CustomMethodCardFieldBlock[]> = {};
  for (const groupKey of Object.keys(PART_NAMES_BY_GROUP) as MethodGroupKey[]) {
    const firstPart = Object.keys(PART_NAMES_BY_GROUP[groupKey])[0];
    const rows = stored[groupKey] as PublishedMethodRow[] | undefined;
    if (!Array.isArray(rows)) continue;
    const textRows = [
      ...((fromText.methodSelections[groupKey] ?? []) as PublishedMethodRow[]),
    ];
    methodSelections[groupKey] = rows.map((row) => {
      const place = textRows.findIndex((text) => text.label === row.label);
      const textRow = place < 0 ? null : textRows.splice(place, 1)[0];
      if (!textRow || (row.sections && firstPart in row.sections)) return row;
      const addedParts = fromText.addedPartsById[textRow.id];
      if (addedParts) addedPartsById[row.id] = addedParts;
      return { ...textRow, ...row, sections: textRow.sections };
    });
  }
  return { methodSelections, addedPartsById };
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
    const fromText = cardsFromDisplaySections(sections);
    const { methodSelections, addedPartsById } = hasMs
      ? withWordsFromText(existingMs as PublishedMethodSelections, fromText)
      : fromText;
    if (hasMethodSelections(methodSelections)) {
      doc.methodSelections = methodSelections;
      if (!hasMs) doc.sections = withTodaysCategoryNames(sections);
      if (Object.keys(addedPartsById).length > 0) {
        doc.customMethodCardFieldBlocksById = {
          ...addedPartsById,
          ...(doc.customMethodCardFieldBlocksById as
            | Record<string, CustomMethodCardFieldBlock[]>
            | undefined),
        };
      }
    }
  }

  if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
    doc.sections = sections;
  }

  return doc;
}
