import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleSaveIsEdit,
} from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { stripCopiedRuleDocument } from "../../lib/create/copiedRuleDocument";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { keepStoredTypeAndPlace } from "../../lib/create/publishedRuleAnalytics";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";

type Rule = {
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
};

/** What the database hands back: no `undefined`, and its own key order. */
function throughDatabase<T>(value: T): T {
  const reversed = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(reversed);
    if (!node || typeof node !== "object") return node;
    return Object.fromEntries(
      Object.entries(node)
        .reverse()
        .map(([key, child]) => [key, reversed(child)]),
    );
  };
  return reversed(JSON.parse(JSON.stringify(value))) as T;
}

/** Opens a stored Rule in the edit flow, changes it, and saves. */
function save(
  stored: Rule,
  change: (_state: CreateFlowState) => Partial<CreateFlowState> = () => ({}),
): Rule {
  const state = createFlowStateForEditingPublishedRule({ id: "r1", ...stored });
  const payload = buildPublishPayload({ ...state, ...change(state) });
  if (payload.ok === false) throw new Error(payload.error);
  const { title, summary = null, document } = payload;
  return throughDatabase({
    title,
    summary,
    document: keepStoredTypeAndPlace(document, stored.document),
  });
}

function finished(state: CreateFlowState): Rule {
  const payload = buildPublishPayload(state);
  if (payload.ok === false) throw new Error(payload.error);
  const { title, summary = null, document } = payload;
  return throughDatabase({ title, summary, document });
}

const own = finished({
  title: "Fern Street Pantry",
  communityContext: "We share food.",
  communityLocation: "Boulder, CO",
  selectedOrganizationTypeIds: ["mutualAid"],
  communityAvatarUrl: "/api/uploads/550e8400-e29b-41d4-a716-446655440000",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We waste less.", signals: "" },
  },
  selectedCommunicationMethodIds: ["signal", "shed-board"],
  selectedDecisionApproachIds: ["consensus-decision-making"],
  customMethodCardMetaById: {
    "shed-board": { label: "Shed board", supportText: "By the door" },
  },
  customMethodCardFieldBlocksById: {
    "shed-board": [
      { kind: "text", id: "b1", blockTitle: "Where", placeholderText: "Shed" },
    ],
  },
} as CreateFlowState);

const copies: Array<[string, Rule]> = [
  ["A Profile copy", { ...own, title: `${own.title} 2` }],
  ["An older Profile copy", { ...own, title: `${own.title} (Copy)` }],
  [
    "Make a copy",
    {
      title: "Elm Street Pantry",
      summary: null,
      document: throughDatabase(
        stripCopiedRuleDocument(own.document) as Record<string, unknown>,
      ),
    },
  ],
  ...Object.entries(useCases).map(([key, fixture]): [string, Rule] => [
    `Duplicate of the use case ${key}`,
    throughDatabase({
      title: fixture.title,
      summary: fixture.summary,
      document: normalizePublishedDocumentForEdit(fixture.document) as Record<
        string,
        unknown
      >,
    }),
  ]),
];

describe.each(copies)("saving a copy made with %s", (_name, copy) => {
  it("is not an edit when nothing changed, on the first save or the next", () => {
    const first = save(copy);
    expect(publishedRuleSaveIsEdit(copy, first)).toBe(false);
    const second = save(first);
    expect(publishedRuleSaveIsEdit(first, second)).toBe(false);
  });

  it("is not an edit when only the title changed", () => {
    const renamed = save(copy, () => ({ title: "Another name" }));
    expect(renamed.title).toBe("Another name");
    expect(publishedRuleSaveIsEdit(copy, renamed)).toBe(false);
  });

  it.each<[string, (_state: CreateFlowState) => Partial<CreateFlowState>]>([
    ["the description", () => ({ communityContext: "Ours now." })],
    [
      "what a value means",
      ({ selectedCoreValueIds, coreValueDetailsByChipId }) => ({
        coreValueDetailsByChipId: {
          ...coreValueDetailsByChipId,
          [selectedCoreValueIds![0]]: { meaning: "Ours now.", signals: "" },
        },
      }),
    ],
    ["a card taken out", () => ({ selectedCommunicationMethodIds: [] })],
    ["a card added", () => ({ selectedMembershipMethodIds: ["open-access"] })],
    ["the picture", () => ({ communityAvatarUrl: "/api/uploads/new" })],
    ["the place", () => ({ communityLocation: "Portland, ME" })],
  ])("is an edit when the owner changes %s", (_part, change) => {
    expect(publishedRuleSaveIsEdit(copy, save(copy, change))).toBe(true);
  });
});

describe("publishedRuleSaveIsEdit", () => {
  it("neither brings back nor counts the words an older version stored for changes", () => {
    const older = {
      ...own,
      document: { ...own.document, howToSuggestChanges: "Email Maya" },
    };
    const opened = createFlowStateForEditingPublishedRule({
      id: "r1",
      ...older,
    });
    expect(JSON.stringify(opened)).not.toContain("Email Maya");
    const saved = save(older);
    expect(saved.document).not.toHaveProperty("howToSuggestChanges");
    expect(publishedRuleSaveIsEdit(older, saved)).toBe(false);
    expect(
      publishedRuleSaveIsEdit(
        older,
        save(older, () => ({ communityLocation: "Portland, ME" })),
      ),
    ).toBe(true);
  });

  it("is not an edit when the stored Rule is sent back as it is", () => {
    expect(publishedRuleSaveIsEdit(own, throughDatabase(own))).toBe(false);
  });

  it("changes nothing in the stored document when nobody touched it", () => {
    const colored = {
      ...own,
      document: { ...own.document, surfaceColor: "hsl(145, 92%, 89%)" },
    };
    expect(save(colored)).toEqual(colored);
  });

  it("is not an edit when only the photo's color came out a shade different", () => {
    const colored = {
      ...own,
      document: { ...own.document, surfaceColor: "hsl(23, 48%, 82%)" },
    };
    const saved = save(colored, () => ({
      previewSurfaceColor: "hsl(24, 48%, 82%)",
    }));
    expect(saved.document.surfaceColor).toBe("hsl(24, 48%, 82%)");
    expect(publishedRuleSaveIsEdit(colored, saved)).toBe(false);
  });

  it("counts a save as an edit when the stored document cannot be opened", () => {
    const broken = {
      summary: null,
      document: { methodSelections: { communication: [null] } },
    };
    expect(publishedRuleSaveIsEdit(broken, own)).toBe(true);
  });
});
