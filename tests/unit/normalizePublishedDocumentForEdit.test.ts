import { describe, expect, it } from "vitest";
import useCasesCompletedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import type { PublishedMethodSelections } from "../../lib/create/buildPublishPayload";
import { membershipPresetFor } from "../../lib/create/finalReviewChipPresets";
import { normalizePublishedDocumentForEdit } from "../../lib/create/normalizePublishedDocumentForEdit";
import { textOnlyRule } from "../fixtures/textOnlyRule";

describe("normalizePublishedDocumentForEdit", () => {
  it("derives methodSelections and coreValues from use-case display sections", () => {
    const fixture = useCasesCompletedRules.mutualAidColorado;
    const normalized = normalizePublishedDocumentForEdit(fixture.document);

    expect(Array.isArray(normalized.coreValues)).toBe(true);
    expect((normalized.coreValues as unknown[]).length).toBeGreaterThan(0);

    const ms = normalized.methodSelections as Record<string, unknown>;
    expect(Array.isArray(ms.membership)).toBe(true);
    expect((ms.membership as unknown[]).length).toBeGreaterThan(0);
    expect(Array.isArray(ms.decisionApproaches)).toBe(true);
    expect((ms.decisionApproaches as unknown[]).length).toBeGreaterThan(0);
  });

  it("is idempotent when methodSelections already exist", () => {
    const once = normalizePublishedDocumentForEdit(
      useCasesCompletedRules.mutualAidColorado.document,
    );
    const twice = normalizePublishedDocumentForEdit(once);
    expect(twice.methodSelections).toEqual(once.methodSelections);
    expect(twice.coreValues).toEqual(once.coreValues);
  });
});

describe("createFlowStateFromPublishedRule with section-only documents", () => {
  it("hydrates method ids from normalized use-case duplicate shape", () => {
    const doc = normalizePublishedDocumentForEdit(
      useCasesCompletedRules.mutualAidColorado.document,
    );
    const patch = createFlowStateFromPublishedRule({
      id: "rule-1",
      title: "Mutual Aid Colorado Template (Copy)",
      summary: "Summary",
      document: doc as Record<string, unknown>,
    });

    expect(patch.selectedMembershipMethodIds?.length).toBeGreaterThan(0);
    expect(patch.selectedDecisionApproachIds?.length).toBeGreaterThan(0);
    expect(patch.selectedCoreValueIds?.length).toBeGreaterThan(0);
    expect(patch.sections).toEqual([]);
  });
});

describe("words of a Rule stored only as text", () => {
  type TextEntry = {
    title: string;
    body?: string;
    blocks?: Array<{ label: string; body: string }>;
  };
  const selectionsFrom = (categoryName: string, entry: TextEntry) =>
    normalizePublishedDocumentForEdit({
      sections: [{ categoryName, entries: [{ body: "", ...entry }] }],
    }).methodSelections as PublishedMethodSelections;

  it("keeps membership words that were stored as one text without a heading", () => {
    const document = normalizePublishedDocumentForEdit({
      sections: [
        {
          categoryName: "Membership",
          entries: [
            { title: "Open admission", body: "Anyone on the street can join." },
          ],
        },
      ],
    });
    const { membership } =
      document.methodSelections as PublishedMethodSelections;
    expect(membership?.[0]?.sections).toEqual({
      eligibility: "",
      joiningProcess: "",
      expectations: "",
    });
    expect(document.customMethodCardFieldBlocksById).toEqual({
      "open-admission": [
        {
          kind: "text",
          id: "added-1",
          blockTitle: "",
          placeholderText: "Anyone on the street can join.",
        },
      ],
    });
  });

  it("knows the older names of the parts", () => {
    const olderNames = [
      ["Conflict management", "Conflict Management"],
      ["Decision-making", "Decision-Making"],
      ["Eligibility and philosophy", "Eligibility & Philosophy"],
      ["Joining process", "Joining Process"],
      ["Expectations and removal", "Expectations & Removal"],
      ["Core principle and scope", "Core Principle & Scope"],
      ["Norms", "Code of Conduct"],
      ["Core principle", "Core Principle"],
      ["Applicable scope", "Applicable Scope"],
      ["Consensus level", "Consensus Level"],
      ["Step-by-step instructions", "Step-by-Step Instructions"],
      ["Objections and deadlocks", "Objections & Deadlocks"],
      ["Process protocol", "Process Protocol"],
      ["Restoration and fallbacks", "Restoration & Fallbacks"],
    ];
    const document: typeof useCasesCompletedRules.mutualAidColorado.document =
      JSON.parse(
        olderNames.reduce(
          (text, [now, older]) => text.replaceAll(`"${now}"`, `"${older}"`),
          JSON.stringify(useCasesCompletedRules.mutualAidColorado.document),
        ),
      );
    const textOf = (categoryName: string, label: string) => {
      const entry: TextEntry | undefined = document.sections.find(
        (section) => section.categoryName === categoryName,
      )?.entries[0];
      const block = entry?.blocks?.find((each) => each.label === label);
      expect(block, label).toBeDefined();
      return block?.body;
    };
    const ms = normalizePublishedDocumentForEdit(document)
      .methodSelections as PublishedMethodSelections;

    expect(ms.membership?.[0]?.sections).toEqual({
      eligibility: textOf("Membership", "Eligibility & Philosophy"),
      joiningProcess: textOf("Membership", "Joining Process"),
      expectations: textOf("Membership", "Expectations & Removal"),
    });
    expect(ms.communication?.[0]?.sections).toEqual({
      corePrinciple: textOf("Communication", "Core Principle & Scope"),
      logisticsAdmin: textOf("Communication", "How it works"),
      codeOfConduct: textOf("Communication", "Code of Conduct"),
    });
    const decisionScope = [textOf("Decision-Making", "Applicable Scope")];
    expect(ms.decisionApproaches?.[0]?.sections).toEqual({
      corePrinciple: textOf("Decision-Making", "Core Principle"),
      applicableScope: decisionScope,
      selectedApplicableScope: decisionScope,
      stepByStepInstructions: textOf(
        "Decision-Making",
        "Step-by-Step Instructions",
      ),
      consensusLevel: 100,
      consensusLevelLine: textOf("Decision-Making", "Consensus Level"),
      objectionsDeadlocks: textOf("Decision-Making", "Objections & Deadlocks"),
    });
    const conflictScope = [textOf("Conflict Management", "Applicable Scope")];
    expect(ms.conflictManagement?.[0]?.sections).toEqual({
      corePrinciple: textOf("Conflict Management", "Core Principle"),
      applicableScope: conflictScope,
      selectedApplicableScope: conflictScope,
      processProtocol: textOf("Conflict Management", "Process Protocol"),
      restorationFallbacks: textOf(
        "Conflict Management",
        "Restoration & Fallbacks",
      ),
    });
  });

  it("keeps parts with names of their own beside the card's own parts", () => {
    const { methodSelections, customMethodCardFieldBlocksById } =
      normalizePublishedDocumentForEdit({
        sections: [
          {
            categoryName: "Membership",
            entries: [
              {
                title: "Acting for the group",
                body: "",
                blocks: [
                  { label: "Do", body: "Say who you are." },
                  { label: "How it works", body: "Ask first." },
                  { label: "Do not", body: "Promise money." },
                ],
              },
            ],
          },
        ],
      });
    const [row] =
      (methodSelections as PublishedMethodSelections).membership ?? [];
    expect(row?.sections).toEqual({
      eligibility: "",
      joiningProcess: "Ask first.",
      expectations: "",
    });
    expect(customMethodCardFieldBlocksById).toEqual({
      [row?.id ?? ""]: [
        expect.objectContaining({
          blockTitle: "Do",
          placeholderText: "Say who you are.",
        }),
        expect.objectContaining({
          blockTitle: "Do not",
          placeholderText: "Promise money.",
        }),
      ],
    });
  });

  it("reads every line of a scope as one item", () => {
    const ms = selectionsFrom("Conflict management", {
      title: "Conflict ladder",
      blocks: [{ label: "Applies to", body: "Rows, late notes\nShared tools" }],
    });
    expect(ms.conflictManagement?.[0]?.sections.applicableScope).toEqual([
      "Rows, late notes",
      "Shared tools",
    ]);
  });

  it("reads the scopes a Rule lists on one line of a decision card one by one", () => {
    const ms = normalizePublishedDocumentForEdit(textOnlyRule)
      .methodSelections as PublishedMethodSelections;
    const scopeOf = (label: string) => {
      const sections = ms.decisionApproaches?.find(
        (row) => row.label === label,
      )?.sections;
      expect(sections?.selectedApplicableScope).toEqual(
        sections?.applicableScope,
      );
      return sections?.applicableScope;
    };
    expect(scopeOf("Decision speeds")).toEqual([
      "Which card to use",
      "Everyday decisions",
      "Emergencies",
      "Roles and working groups",
    ]);
    expect(scopeOf("One person decides")).toEqual([
      "Decisions that affect everyone",
      "Big decisions",
      "Changing this Rule",
    ]);
  });

  it.each([
    [
      "Decision-making",
      "decisionApproaches",
      "The shed, the tools and the van",
    ],
    [
      "Decision-making",
      "decisionApproaches",
      "Fiscal sponsor, parent or legal entity",
    ],
    [
      "Decision-making",
      "decisionApproaches",
      "Emergencies, day or night\nBig decisions",
    ],
    ["Conflict management", "conflictManagement", "Emergencies, Big decisions"],
  ] as const)(
    "keeps commas in a scope of %s (%s): %s",
    (category, group, body) => {
      const ms = selectionsFrom(category, {
        title: "Our own card",
        blocks: [{ label: "Applies to", body }],
      });
      expect(ms[group]?.[0]?.sections.applicableScope).toEqual(
        body.split("\n"),
      );
    },
  );

  it("uses the library words the finished Rule shows for the old filler text", () => {
    const ms = selectionsFrom("Membership", {
      title: "Open admission",
      body: "Suggested focus for this governance area. Replace with your own language in the create flow.",
    });
    expect(ms.membership?.[0]?.sections).toEqual(
      membershipPresetFor("open-admission"),
    );
  });

  it("reads the words again for a copy that was stored without them", () => {
    const { document } = useCasesCompletedRules.mutualAidColorado;
    const whole = normalizePublishedDocumentForEdit(document);
    const ms = whole.methodSelections as PublishedMethodSelections;
    const storedWithoutWords = {
      ...whole,
      methodSelections: {
        ...ms,
        membership: ms.membership?.map((row) => ({ ...row, sections: {} })),
      },
    };
    expect(normalizePublishedDocumentForEdit(storedWithoutWords)).toEqual(
      whole,
    );
  });

  it("brings back parts with names of their own for a copy that was stored without them", () => {
    const whole = normalizePublishedDocumentForEdit(textOnlyRule);
    const { customMethodCardFieldBlocksById: added, ...rest } = whole;
    const ms = whole.methodSelections as PublishedMethodSelections;
    expect(Object.keys(added ?? {})).not.toHaveLength(0);
    const storedWithoutWords = {
      ...rest,
      methodSelections: Object.fromEntries(
        Object.entries(ms).map(([group, rows]) => [
          group,
          rows.map(({ id, label }) => ({ id, label, sections: {} })),
        ]),
      ),
    };
    expect(normalizePublishedDocumentForEdit(storedWithoutWords)).toEqual(
      whole,
    );
  });
});
