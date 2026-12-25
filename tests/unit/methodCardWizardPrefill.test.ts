import { describe, expect, it } from "vitest";
import {
  buildMethodCardWizardInitialValues,
  coreValueDetailsFromWizardFieldBlocks,
  facetDetailsToWizardFieldBlocks,
} from "../../lib/create/methodCardWizardPrefill";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";

const cardId = "signal";
const blocks: CustomMethodCardFieldBlock[] = [
  { kind: "text", id: "b1", blockTitle: "Notes", placeholderText: "…" },
];

const headings = {
  meaning: "Meaning",
  signals: "Signals",
};

describe("buildMethodCardWizardInitialValues", () => {
  it("uses fallback title and description when meta is missing", () => {
    expect(
      buildMethodCardWizardInitialValues({
        cardId,
        fallbackTitle: "Signal",
        fallbackDescription: "Encrypted messaging.",
        meta: {},
        persistedBlocks: {},
        draftFieldBlocks: null,
      }),
    ).toEqual({
      title: "Signal",
      description: "Encrypted messaging.",
      fieldBlocks: [],
    });
  });

  it("maps facet body fields onto wizard blocks when none exist yet", () => {
    expect(
      buildMethodCardWizardInitialValues({
        cardId,
        fallbackTitle: "Signal",
        fallbackDescription: "Encrypted messaging.",
        meta: {},
        persistedBlocks: {},
        draftFieldBlocks: null,
        facetPrefill: {
          group: "coreValues",
          draft: {
            meaning: "Privacy first.",
            signals: "Admins steward access.",
          },
          headings,
        },
      }).fieldBlocks,
    ).toEqual([
      {
        kind: "text",
        id: "facet-meaning",
        blockTitle: "Meaning",
        placeholderText: "Privacy first.",
      },
      {
        kind: "text",
        id: "facet-signals",
        blockTitle: "Signals",
        placeholderText: "Admins steward access.",
      },
    ]);
  });

  it("prefers persisted meta title and description over fallbacks", () => {
    expect(
      buildMethodCardWizardInitialValues({
        cardId,
        fallbackTitle: "Signal",
        fallbackDescription: "Encrypted messaging.",
        meta: {
          [cardId]: { label: "Our Signal", supportText: "Private ops." },
        },
        persistedBlocks: { [cardId]: blocks },
        draftFieldBlocks: null,
      }),
    ).toEqual({
      title: "Our Signal",
      description: "Private ops.",
      fieldBlocks: blocks,
    });
  });

  it("overlays current facet field values onto matching persisted blocks", () => {
    const persisted: CustomMethodCardFieldBlock[] = [
      {
        kind: "text",
        id: "facet-meaning",
        blockTitle: "Meaning",
        placeholderText: "Stale principle",
      },
      {
        kind: "text",
        id: "extra-notes",
        blockTitle: "Notes",
        placeholderText: "keep",
      },
    ];
    expect(
      buildMethodCardWizardInitialValues({
        cardId,
        fallbackTitle: "Signal",
        fallbackDescription: "Encrypted messaging.",
        meta: {},
        persistedBlocks: { [cardId]: persisted },
        draftFieldBlocks: null,
        facetPrefill: {
          group: "coreValues",
          draft: {
            meaning: "Updated principle",
            signals: "Updated logistics",
          },
          headings,
        },
      }).fieldBlocks,
    ).toEqual([
      {
        kind: "text",
        id: "facet-meaning",
        blockTitle: "Meaning",
        placeholderText: "Updated principle",
      },
      {
        kind: "text",
        id: "extra-notes",
        blockTitle: "Notes",
        placeholderText: "keep",
      },
      {
        kind: "text",
        id: "facet-signals",
        blockTitle: "Signals",
        placeholderText: "Updated logistics",
      },
    ]);
  });

  it("prefers in-modal field-block drafts over persisted blocks", () => {
    const draft: CustomMethodCardFieldBlock[] = [
      { kind: "proportion", id: "p1", blockTitle: "Share", defaultPercent: 40 },
    ];
    expect(
      buildMethodCardWizardInitialValues({
        cardId,
        fallbackTitle: "Signal",
        fallbackDescription: "Encrypted messaging.",
        meta: {
          [cardId]: { label: "Our Signal", supportText: "Private ops." },
        },
        persistedBlocks: { [cardId]: blocks },
        draftFieldBlocks: draft,
      }).fieldBlocks,
    ).toEqual(draft);
  });
});

describe("facetDetailsToWizardFieldBlocks", () => {
  it("keeps catalog field headings when facet copy is empty", () => {
    expect(
      facetDetailsToWizardFieldBlocks({
        group: "coreValues",
        draft: {
          meaning: "  ",
          signals: "",
        },
        headings,
      }),
    ).toEqual([
      {
        kind: "text",
        id: "facet-meaning",
        blockTitle: "Meaning",
        placeholderText: "  ",
      },
      {
        kind: "text",
        id: "facet-signals",
        blockTitle: "Signals",
        placeholderText: "",
      },
    ]);
  });

  it("maps core value meaning and signals onto text blocks", () => {
    expect(
      facetDetailsToWizardFieldBlocks({
        group: "coreValues",
        draft: {
          meaning: "Everyone can join.",
          signals: "Inaccessible venues.",
        },
        headings: {
          meaning: "What does this value mean to your group?",
          signals: "Signals of Violation",
        },
      }),
    ).toEqual([
      {
        kind: "text",
        id: "facet-meaning",
        blockTitle: "What does this value mean to your group?",
        placeholderText: "Everyone can join.",
      },
      {
        kind: "text",
        id: "facet-signals",
        blockTitle: "Signals of Violation",
        placeholderText: "Inaccessible venues.",
      },
    ]);
  });
});

describe("coreValueDetailsFromWizardFieldBlocks", () => {
  it("reads meaning and signals from facet block ids", () => {
    expect(
      coreValueDetailsFromWizardFieldBlocks(
        [
          {
            kind: "text",
            id: "facet-meaning",
            blockTitle: "Meaning",
            placeholderText: "Updated meaning",
          },
          {
            kind: "text",
            id: "facet-signals",
            blockTitle: "Signals",
            placeholderText: "Updated signals",
          },
        ],
        { meaning: "old m", signals: "old s", supportText: "keep" },
      ),
    ).toEqual({
      meaning: "Updated meaning",
      signals: "Updated signals",
      supportText: "keep",
    });
  });
});
