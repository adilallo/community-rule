import type {
  CoreValueDetailEntry,
  CreateFlowState,
} from "../../app/(app)/create/types";
import {
  facetBlockHasContent,
  type CustomMethodCardFieldBlock,
} from "./customMethodCardFieldBlocks";

/** Seed for {@link CustomMethodCardWizard} when Customize opens on an existing card. */
export type MethodCardWizardInitialValues = {
  title: string;
  description: string;
  fieldBlocks: CustomMethodCardFieldBlock[];
};

export type MethodCardWizardFacetPrefill = {
  group: "coreValues";
  draft: CoreValueDetailEntry;
  headings: {
    meaning: string;
    signals: string;
  };
};

const TEXT_BODY_MAX = 8000;

const MEANING_ID = "facet-meaning";
const SIGNALS_ID = "facet-signals";

/**
 * Meaning and signals belong to every value. Taken out, they would come back
 * with their old text, see {@link coreValueDetailsFromWizardFieldBlocks}.
 */
export function isValueOwnSectionId(id: string): boolean {
  return id === MEANING_ID || id === SIGNALS_ID;
}

function textBlock(
  id: string,
  blockTitle: string,
  placeholderText: string,
): CustomMethodCardFieldBlock {
  return {
    kind: "text",
    id,
    blockTitle,
    placeholderText: placeholderText.slice(0, TEXT_BODY_MAX),
  };
}

/**
 * Meaning and signals as wizard field blocks, so Customize can edit them on
 * step 3. Empty copy still yields the headings, to be filled in the wizard.
 */
export function facetDetailsToWizardFieldBlocks(
  prefill: MethodCardWizardFacetPrefill,
): CustomMethodCardFieldBlock[] {
  return [
    textBlock(MEANING_ID, prefill.headings.meaning, prefill.draft.meaning),
    textBlock(SIGNALS_ID, prefill.headings.signals, prefill.draft.signals),
  ];
}

function overlayBlockValue(
  existing: CustomMethodCardFieldBlock,
  incoming: CustomMethodCardFieldBlock,
): CustomMethodCardFieldBlock {
  if (existing.kind === "text" && incoming.kind === "text") {
    return { ...existing, placeholderText: incoming.placeholderText };
  }
  if (existing.kind === "badges" && incoming.kind === "badges") {
    return { ...existing, options: [...incoming.options] };
  }
  if (existing.kind === "proportion" && incoming.kind === "proportion") {
    return { ...existing, defaultPercent: incoming.defaultPercent };
  }
  if (existing.kind === "upload" && incoming.kind === "upload") {
    return {
      ...existing,
      fileName: incoming.fileName,
      ...(incoming.assetUrl !== undefined
        ? { assetUrl: incoming.assetUrl }
        : {}),
    };
  }
  return incoming;
}

/**
 * Keep extra wizard-only blocks, but refresh facet-* field values from the
 * current modal editors so Customize does not show a stale copy.
 */
export function overlayFacetPrefillValues(
  blocks: CustomMethodCardFieldBlock[],
  prefill: MethodCardWizardFacetPrefill,
): CustomMethodCardFieldBlock[] {
  const incoming = facetDetailsToWizardFieldBlocks(prefill);
  const incomingById = new Map(incoming.map((block) => [block.id, block]));
  const seen = new Set<string>();
  const next = blocks.map((block) => {
    const overlay = incomingById.get(block.id);
    if (!overlay) {
      return block;
    }
    seen.add(block.id);
    return overlayBlockValue(block, overlay);
  });
  for (const block of incoming) {
    if (seen.has(block.id) || !facetBlockHasContent(block)) {
      continue;
    }
    next.push(block);
  }
  return next;
}

function textPlaceholderForBlockId(
  blocks: CustomMethodCardFieldBlock[],
  id: string,
): string | undefined {
  const block = blocks.find((b) => b.id === id);
  if (!block || block.kind !== "text") {
    return undefined;
  }
  return block.placeholderText;
}

/** Map Customize wizard field blocks back onto meaning/signals for a value chip. */
export function coreValueDetailsFromWizardFieldBlocks(
  blocks: CustomMethodCardFieldBlock[],
  fallback: CoreValueDetailEntry,
): CoreValueDetailEntry {
  return {
    meaning: textPlaceholderForBlockId(blocks, MEANING_ID) ?? fallback.meaning,
    signals: textPlaceholderForBlockId(blocks, SIGNALS_ID) ?? fallback.signals,
    ...(fallback.supportText !== undefined
      ? { supportText: fallback.supportText }
      : {}),
  };
}

/**
 * Title, support text, and field blocks for the custom-policy wizard, preferring
 * in-modal drafts over persisted meta/blocks. When the card has no wizard
 * blocks yet, facet body fields are mapped onto step-3 blocks.
 */
export function buildMethodCardWizardInitialValues(args: {
  cardId: string;
  fallbackTitle: string;
  fallbackDescription: string;
  meta: CreateFlowState["customMethodCardMetaById"];
  persistedBlocks: CreateFlowState["customMethodCardFieldBlocksById"];
  draftFieldBlocks: CustomMethodCardFieldBlock[] | null;
  facetPrefill?: MethodCardWizardFacetPrefill;
}): MethodCardWizardInitialValues {
  const metaRow = args.meta?.[args.cardId];
  const persisted = args.persistedBlocks?.[args.cardId];
  let fieldBlocks =
    args.draftFieldBlocks !== null
      ? structuredClone(args.draftFieldBlocks)
      : Array.isArray(persisted) && persisted.length > 0
        ? structuredClone(persisted)
        : [];
  if (fieldBlocks.length === 0 && args.facetPrefill) {
    fieldBlocks = facetDetailsToWizardFieldBlocks(args.facetPrefill);
  } else if (fieldBlocks.length > 0 && args.facetPrefill) {
    fieldBlocks = overlayFacetPrefillValues(fieldBlocks, args.facetPrefill);
  }
  return {
    title: metaRow?.label ?? args.fallbackTitle,
    description: metaRow?.supportText ?? args.fallbackDescription,
    fieldBlocks,
  };
}
