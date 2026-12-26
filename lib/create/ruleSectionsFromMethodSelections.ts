import type {
  CommunityRuleEntry,
  CommunityRuleLabeledBlock,
  CommunityRuleSection,
} from "../../app/components/type/CommunityRule/CommunityRule.types";
import type { PublishedMethodSelections } from "./buildPublishPayload";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import { decisionApproachScopeForPublish } from "./decisionApproachKeyResources";
import {
  CONSENSUS_STOPS,
  consensusSentence,
  namesThreeQuarters,
} from "./consensusShare";
import { isCatalogMethodCardId } from "./customRuleFacets";
import {
  COPIED_CONSENSUS_LEVEL_ID,
  foldCopiedOwnParts,
} from "./methodCardOwnParts";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";
import { templateCategoryToGroupKey } from "./templateReviewMapping";

/** Uses filename extension and/or URL path so uploads render as `<img>` vs file link on read-only surfaces. */
export function wizardUploadDisplaysAsImage(
  fileName: string | null,
  assetUrl: string | null,
): boolean {
  if (fileName && /\.(jpe?g|png|gif|webp)$/i.test(fileName)) return true;
  if (assetUrl && /\.(jpe?g|png|gif|webp)(\?|#|$)/i.test(assetUrl)) return true;
  return false;
}

/**
 * Serialize wizard-authored field blocks into Community Rule labeled rows for
 * read-only surfaces (completed step, exported views). Matches how those blocks
 * are edited in-app; `placeholderText` holds the author's answer for text blocks.
 */
export function labeledBlocksFromCustomMethodCardFieldBlocks(
  blocks: CustomMethodCardFieldBlock[],
): CommunityRuleLabeledBlock[] {
  const out: CommunityRuleLabeledBlock[] = [];
  for (const b of blocks) {
    switch (b.kind) {
      case "text": {
        const body = nonEmptyTrimmed(b.placeholderText);
        if (body) out.push({ label: b.blockTitle, body });
        break;
      }
      case "badges": {
        const opts = b.options.filter((x) => typeof x === "string" && x.trim().length > 0);
        if (opts.length === 0) break;
        out.push({ label: b.blockTitle, body: opts.join(", ") });
        break;
      }
      case "upload": {
        const name = nonEmptyTrimmed(b.fileName);
        const url = nonEmptyTrimmed(b.assetUrl);
        if (url) {
          if (wizardUploadDisplaysAsImage(name, url)) {
            out.push({
              label: b.blockTitle,
              body: "",
              imageUrl: url,
            });
          } else {
            out.push({
              label: b.blockTitle,
              body: name ?? url,
              fileUrl: url,
            });
          }
        } else if (name) {
          out.push({ label: b.blockTitle, body: name });
        }
        break;
      }
      case "proportion":
        out.push({
          label: b.blockTitle,
          body: `${b.defaultPercent}%`,
        });
        break;
      default:
        break;
    }
  }
  return out;
}

export type CommunityRuleEntryFromChipOptions = {
  consensusLevelKey?: string;
  /**
   * Copy used when `consensusLevel` is absent. `null` means the figure was
   * dropped on purpose (a seeded share on an empty custom card) and must not print.
   */
  missingConsensusBody?: string | null;
  customFieldBlocks?: CustomMethodCardFieldBlock[];
  /** Wizard step-2 policy description (`customMethodCardMetaById.supportText`). */
  supportText?: string;
  /** Catalog method id, used when stored consensus copy is not a percentage. */
  methodId?: string;
};

export const APPLICABLE_SCOPE_LABEL = "Applicable scope";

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
  applicableScope: APPLICABLE_SCOPE_LABEL,
  stepByStepInstructions: "Step-by-step instructions",
  consensusLevel: "Consensus level",
  objectionsDeadlocks: "Objections and deadlocks",
};

const CM_LABELS: Record<string, string> = {
  corePrinciple: "Core principle",
  applicableScope: APPLICABLE_SCOPE_LABEL,
  processProtocol: "How it works",
  restorationFallbacks: "Protections and fallbacks",
};

/** Names of a library card's own parts, in the order a finished Rule prints them. */
export const OWN_PART_LABELS = {
  communication: COMM_LABELS,
  membership: MEM_LABELS,
  decisionApproaches: DEC_LABELS,
  conflictManagement: CM_LABELS,
} as const;

/** Agreements that count something other than members, such as tokens. */
const LEVEL_SENTENCE_BY_ID: ReadonlyMap<string, string> = new Map(
  decisionApproachesMessages.methods.flatMap((method) =>
    "levelSentence" in method && method.levelSentence
      ? [[method.id, method.levelSentence] as const]
      : [],
  ),
);

/** Lazy consensus is the only card where saying nothing counts as a yes. */
export function silenceCountsAsYes(methodId: string | undefined): boolean {
  return methodId === "lazy-consensus";
}

function consensusLevelBody(
  value: unknown,
  whenMissing: string | null,
  methodId?: string,
): string | null {
  const copy = decisionApproachesMessages.consensusLevelDisplay;
  const isLazy = silenceCountsAsYes(methodId);
  if (isLazy && (!value || value === 100)) return copy.lazyConsensus;
  if (typeof value !== "number" || Number.isNaN(value)) return whenMissing;
  // A Rule from the old slider can hold half or less, which has no words here.
  if (value > 0 && value <= 50) return `${value}%`;
  return consensusSentence(
    value,
    isLazy,
    methodId === undefined ? undefined : LEVEL_SENTENCE_BY_ID.get(methodId),
  );
}

// Rules finished before the share was printed in words still hold these lines.
const OLD_NO_NUMBER_LINE = "No set share";
const OLD_THREE_QUARTERS_LINES: readonly string[] = [
  "Our supermajority share",
  "At least three quarters of those who vote",
];
const OLD_LAZY_CONSENSUS_LINES: readonly string[] = [
  "Every active member. Silence counts as consent.",
  consensusSentence(100, true),
];

/**
 * Each line a level has now or had before, with the one line that stands for
 * it when two Rules are compared.
 */
const COMPARABLE_LEVEL_LINES: ReadonlyMap<string, string> = new Map([
  ...OLD_LAZY_CONSENSUS_LINES.map(
    (line) =>
      [
        line,
        decisionApproachesMessages.consensusLevelDisplay.lazyConsensus,
      ] as const,
  ),
  ...OLD_THREE_QUARTERS_LINES.map(
    (line) =>
      [
        line,
        decisionApproachesMessages.consensusLevelDisplay.supermajorityShare,
      ] as const,
  ),
  ...[...LEVEL_SENTENCE_BY_ID.values()].flatMap((sentence) =>
    Array.from({ length: 101 - CONSENSUS_STOPS[0] }, (_, index) => {
      const level = CONSENSUS_STOPS[0] + index;
      return [
        consensusSentence(level, false, sentence),
        consensusSentence(level),
      ] as const;
    }),
  ),
]);

/** For comparing two Rules only: a reworded level line is not an edit. */
export function withComparableLevelLines(
  document: Record<string, unknown>,
): Record<string, unknown> {
  if (!Array.isArray(document.sections)) return document;
  const blockWithLine = (block: Partial<CommunityRuleLabeledBlock>) =>
    block?.label === DEC_LABELS.consensusLevel && typeof block.body === "string"
      ? { ...block, body: COMPARABLE_LEVEL_LINES.get(block.body) ?? block.body }
      : block;
  const entryWithLine = (entry: Partial<CommunityRuleEntry>) =>
    Array.isArray(entry?.blocks)
      ? { ...entry, blocks: entry.blocks.map(blockWithLine) }
      : entry;
  return {
    ...document,
    sections: document.sections.map((section) =>
      Array.isArray(section?.entries)
        ? { ...section, entries: section.entries.map(entryWithLine) }
        : section,
    ),
  };
}

/**
 * Reads back what this card would print under "Consensus level". `{}` is the
 * line of a card that stores no level. `null` means somebody wrote the words,
 * or another card did, and turning them into a level would print others.
 */
export function readPrintedConsensusLevel(
  words: string,
  methodId: string,
): { level?: number } | null {
  const number = /^(\d+)\s*%?$/.exec(words);
  if (number && Number(number[1]) <= 100) return { level: Number(number[1]) };
  if (words === OLD_NO_NUMBER_LINE) return { level: 0 };
  if (
    silenceCountsAsYes(methodId) &&
    OLD_LAZY_CONSENSUS_LINES.includes(words)
  ) {
    return { level: 0 };
  }
  if (
    CARDS_AT_THREE_QUARTERS.has(methodId) &&
    (OLD_THREE_QUARTERS_LINES.includes(words) ||
      words ===
        decisionApproachesMessages.consensusLevelDisplay.supermajorityShare)
  ) {
    return {};
  }
  for (let level = 0; level <= 100; level++) {
    if (consensusLevelBody(level, null, methodId) === words) return { level };
    // Rules finished before this agreement had a sentence of its own.
    if (
      LEVEL_SENTENCE_BY_ID.has(methodId) &&
      consensusSentence(level) === words
    ) {
      return { level };
    }
  }
  return null;
}

export function nonEmptyTrimmed(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const t = s.trim();
  return t.length > 0 ? t : null;
}

export function formatScopePayload(val: unknown): string | null {
  if (typeof val === "string") return nonEmptyTrimmed(val);
  if (!Array.isArray(val)) return null;
  const lines = val.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  if (lines.length === 0) return null;
  return lines.join("\n");
}

/**
 * Conflict-management applicable scope is a single textarea; preset JSON often
 * splits one sentence across multiple strings (legacy chip fragments). Join
 * with ", " for normal sentence display. Prefer non-empty `selectedApplicableScope`
 * when present, otherwise `applicableScope`.
 */
export function formatConflictApplicableScopeForTextarea(
  selectedApplicableScope: readonly string[],
  applicableScope: readonly string[],
): string {
  const sel = selectedApplicableScope.filter(
    (x): x is string => typeof x === "string" && x.trim().length > 0,
  );
  const app = applicableScope.filter(
    (x): x is string => typeof x === "string" && x.trim().length > 0,
  );
  const parts = sel.length > 0 ? sel : app;
  if (parts.length === 0) return "";
  return parts.join(", ");
}

export function blocksFromKeyedRecord(
  sections: Record<string, unknown>,
  labelByKey: Record<string, string>,
  options?: {
    consensusLevelKey?: string;
    missingConsensusBody?: string | null;
    methodId?: string;
  },
): CommunityRuleLabeledBlock[] {
  const blocks: CommunityRuleLabeledBlock[] = [];
  const whenMissing =
    options?.missingConsensusBody === undefined
      ? decisionApproachesMessages.consensusLevelDisplay.supermajorityShare
      : options.missingConsensusBody;
  for (const [key, label] of Object.entries(labelByKey)) {
    if (options?.consensusLevelKey === key) {
      const body = consensusLevelBody(
        sections[key],
        whenMissing,
        options.methodId,
      );
      if (body) blocks.push({ label, body });
      continue;
    }
    const raw = sections[key];
    const text =
      key === "applicableScope" || key === "selectedApplicableScope"
        ? formatScopePayload(raw)
        : nonEmptyTrimmed(raw);
    if (text) blocks.push({ label, body: text });
  }
  return blocks;
}

export function communityRuleEntryFromMethodChip(
  title: string,
  sections: Record<string, unknown>,
  labelByKey: Record<string, string>,
  options?: CommunityRuleEntryFromChipOptions,
): CommunityRuleEntry | null {
  const presetBlocks = blocksFromKeyedRecord(
    sections,
    labelByKey,
    options?.consensusLevelKey
      ? {
          consensusLevelKey: options.consensusLevelKey,
          missingConsensusBody: options.missingConsensusBody,
          methodId: options.methodId,
        }
      : undefined,
  );
  const wizardBlocks =
    options?.customFieldBlocks && options.customFieldBlocks.length > 0
      ? labeledBlocksFromCustomMethodCardFieldBlocks(options.customFieldBlocks)
      : [];
  const blocks = [...presetBlocks, ...wizardBlocks];
  const description = nonEmptyTrimmed(options?.supportText);
  if (blocks.length === 0) {
    return { title, body: description ?? "" };
  }
  return {
    title,
    body: description ?? "",
    blocks,
  };
}

function decisionApproachHasPublishableFacetCopy(
  sections: Record<string, unknown>,
): boolean {
  return Boolean(
    nonEmptyTrimmed(sections.corePrinciple) ||
      nonEmptyTrimmed(sections.stepByStepInstructions) ||
      nonEmptyTrimmed(sections.objectionsDeadlocks) ||
      formatScopePayload(sections.applicableScope) ||
      formatScopePayload(sections.selectedApplicableScope),
  );
}

/**
 * Catalog methods publish their consensus figure. User-authored custom cards
 * often seed `75` with empty facet copy — skip that unless the author actually
 * filled decision sections. Wizard field blocks (including proportion) are the
 * source of truth when present.
 */
function shouldPublishDecisionConsensusLevel(
  sections: Record<string, unknown>,
  customFieldBlocks?: CustomMethodCardFieldBlock[],
): boolean {
  if (
    typeof sections.consensusLevel !== "number" ||
    Number.isNaN(sections.consensusLevel)
  ) {
    return false;
  }
  if (customFieldBlocks && customFieldBlocks.length > 0) {
    return false;
  }
  return decisionApproachHasPublishableFacetCopy(sections);
}

/** Drop seeded / wizard-superseded `consensusLevel` before publish or hydrate. */
export function withoutUnpublishedDecisionConsensus(
  sections: Record<string, unknown>,
  customFieldBlocks?: CustomMethodCardFieldBlock[],
): Record<string, unknown> {
  if (shouldPublishDecisionConsensusLevel(sections, customFieldBlocks)) {
    return sections;
  }
  if (!("consensusLevel" in sections)) return sections;
  const next = { ...sections };
  delete next.consensusLevel;
  return next;
}

export function sectionFromCommunication(
  ms: NonNullable<PublishedMethodSelections["communication"]>,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection | null {
  if (ms.length === 0) return null;
  const entries: CommunityRuleEntry[] = [];
  for (const m of ms) {
    const { details: sec, addedParts } = foldCopiedOwnParts(
      COMM_LABELS,
      m.sections as unknown as Record<string, unknown>,
      customFieldBlocksById?.[m.id],
    );
    const e = communityRuleEntryFromMethodChip(m.label, sec, COMM_LABELS, {
      customFieldBlocks: addedParts,
      supportText: m.supportText,
    });
    if (e) entries.push(e);
  }
  return entries.length > 0
    ? { categoryName: RULE_SECTION_CATEGORY.communication, entries }
    : null;
}

export function sectionFromMembership(
  ms: NonNullable<PublishedMethodSelections["membership"]>,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection | null {
  if (ms.length === 0) return null;
  const entries: CommunityRuleEntry[] = [];
  for (const m of ms) {
    const { details: sec, addedParts } = foldCopiedOwnParts(
      MEM_LABELS,
      m.sections as unknown as Record<string, unknown>,
      customFieldBlocksById?.[m.id],
    );
    const e = communityRuleEntryFromMethodChip(m.label, sec, MEM_LABELS, {
      customFieldBlocks: addedParts,
      supportText: m.supportText,
    });
    if (e) entries.push(e);
  }
  return entries.length > 0
    ? { categoryName: RULE_SECTION_CATEGORY.membership, entries }
    : null;
}

/**
 * Library cards that store no level because their steps ask for three
 * quarters. On any other card that line would claim a share the community
 * never set.
 */
const CARDS_AT_THREE_QUARTERS: ReadonlySet<string> = new Set(
  decisionApproachesMessages.methods
    .filter((method) => !("consensusLevel" in method.sections))
    .map((method) => method.id),
);

/**
 * True while such a card's steps still say so. A finished Rule can hold steps
 * without a vote, and a community can write its own.
 */
export function isCardAtThreeQuarters(
  methodId: string,
  steps: unknown,
): boolean {
  return (
    CARDS_AT_THREE_QUARTERS.has(methodId) &&
    typeof steps === "string" &&
    namesThreeQuarters(steps)
  );
}

/** The line this card prints under "Consensus level", or `null` for none. */
export function printedConsensusLevel(
  level: number,
  methodId: string,
): string | null {
  return consensusLevelBody(level, null, methodId);
}

export function sectionFromDecision(
  ms: NonNullable<PublishedMethodSelections["decisionApproaches"]>,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection | null {
  if (ms.length === 0) return null;
  const entries: CommunityRuleEntry[] = [];
  for (const m of ms) {
    const savedBlocks = customFieldBlocksById?.[m.id];
    const { details: sec, addedParts } = foldCopiedOwnParts(
      DEC_LABELS,
      m.sections as unknown as Record<string, unknown>,
      savedBlocks,
    );
    const hasOwnLevel =
      isCatalogMethodCardId(m.id) ||
      savedBlocks?.some((block) => block.id === COPIED_CONSENSUS_LEVEL_ID);
    const hasNumber =
      typeof sec.consensusLevel === "number" &&
      !Number.isNaN(sec.consensusLevel);
    // The card's standard line would contradict a level written by hand.
    const isLevelInWords =
      !hasNumber &&
      addedParts.some(
        ({ blockTitle }) =>
          blockTitle.trim().toLowerCase() ===
          DEC_LABELS.consensusLevel.toLowerCase(),
      );
    const merged: Record<string, unknown> = { ...sec };
    const scope = formatScopePayload(
      decisionApproachScopeForPublish(
        Array.isArray(sec.applicableScope) ? sec.applicableScope : [],
        Array.isArray(sec.selectedApplicableScope)
          ? sec.selectedApplicableScope
          : [],
      ),
    );
    if (scope) merged.applicableScope = scope;
    delete merged.selectedApplicableScope;
    const e = communityRuleEntryFromMethodChip(
      m.label,
      withoutUnpublishedDecisionConsensus(
        merged,
        hasOwnLevel ? undefined : addedParts,
      ),
      DEC_LABELS,
      {
        consensusLevelKey: isLevelInWords ? undefined : "consensusLevel",
        missingConsensusBody:
          !hasNumber && isCardAtThreeQuarters(m.id, sec.stepByStepInstructions)
            ? undefined
            : null,
        customFieldBlocks: addedParts,
        supportText: m.supportText,
        methodId: m.id,
      },
    );
    if (e) entries.push(e);
  }
  return entries.length > 0
    ? { categoryName: RULE_SECTION_CATEGORY.decisionMaking, entries }
    : null;
}

export function sectionFromConflict(
  ms: NonNullable<PublishedMethodSelections["conflictManagement"]>,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection | null {
  if (ms.length === 0) return null;
  const entries: CommunityRuleEntry[] = [];
  for (const m of ms) {
    const { details: sec, addedParts } = foldCopiedOwnParts(
      CM_LABELS,
      m.sections as unknown as Record<string, unknown>,
      customFieldBlocksById?.[m.id],
    );
    const merged: Record<string, unknown> = { ...sec };
    const scope =
      formatScopePayload(sec.selectedApplicableScope) ??
      formatScopePayload(sec.applicableScope);
    if (scope) merged.applicableScope = scope;
    delete merged.selectedApplicableScope;
    const e = communityRuleEntryFromMethodChip(m.label, merged, CM_LABELS, {
      customFieldBlocks: addedParts,
      supportText: m.supportText,
    });
    if (e) entries.push(e);
  }
  return entries.length > 0
    ? { categoryName: RULE_SECTION_CATEGORY.conflictManagement, entries }
    : null;
}

/**
 * Swap template `sections` method rows for entries built from
 * `methodSelections`.
 */
export function replaceMethodSectionsWithMethodSelections(
  sections: CommunityRuleSection[],
  ms: PublishedMethodSelections,
  customFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>,
): CommunityRuleSection[] {
  return sections.map((s) => {
    const gk = templateCategoryToGroupKey(s.categoryName);
    if (gk === "communication" && ms.communication?.length) {
      return sectionFromCommunication(ms.communication, customFieldBlocksById) ?? s;
    }
    if (gk === "membership" && ms.membership?.length) {
      return sectionFromMembership(ms.membership, customFieldBlocksById) ?? s;
    }
    if (gk === "decisionApproaches" && ms.decisionApproaches?.length) {
      return sectionFromDecision(ms.decisionApproaches, customFieldBlocksById) ?? s;
    }
    if (gk === "conflictManagement" && ms.conflictManagement?.length) {
      return sectionFromConflict(ms.conflictManagement, customFieldBlocksById) ?? s;
    }
    return s;
  });
}
