import { describe, it, expect } from "vitest";
import { buildFinalReviewCategoriesFromState } from "../../lib/create/buildFinalReviewCategories";
import type { CreateFlowState } from "../../app/(app)/create/types";

const NAMES = {
  values: "Values",
  communication: "Communication",
  membership: "Membership",
  decisions: "Decision-making",
  conflict: "Conflict management",
};

function rowsWith(
  chipsByName: Partial<Record<string, string[]>>,
): { name: string; chips: string[] }[] {
  return [
    "Values",
    "Communication",
    "Membership",
    "Decision-making",
    "Conflict management",
  ].map((name) => ({ name, chips: chipsByName[name] ?? [] }));
}

describe("buildFinalReviewCategoriesFromState", () => {
  it("returns five empty rows when state has no selections and no sections", () => {
    expect(buildFinalReviewCategoriesFromState({}, NAMES)).toEqual(rowsWith({}));
  });

  it("resolves method ids to labels from message presets", () => {
    // IDs here match `messages/en/create/customRule/*.json` `methods[].id`.
    // Same shape `buildTemplateCustomizePrefill` emits via methodSlugFromTitle.
    const state: CreateFlowState = {
      selectedCommunicationMethodIds: ["signal", "in-person-meetings"],
      selectedMembershipMethodIds: ["open-admission"],
      selectedDecisionApproachIds: ["lazy-consensus"],
      selectedConflictManagementIds: ["conflict-ladder"],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    const byName = new Map(rows.map((r) => [r.name, r.chips]));
    expect(byName.get("Communication")).toEqual([
      "Signal",
      "In-person meetings",
    ]);
    expect(byName.get("Membership")).toEqual(["Open admission"]);
    expect(byName.get("Decision-making")).toEqual(["Lazy consensus"]);
    expect(byName.get("Conflict management")).toEqual(["Conflict ladder"]);
    expect(byName.get("Values")).toEqual([]);
  });

  it("derives core values via buildCoreValuesForDocument (snapshot + selected ids)", () => {
    const state: CreateFlowState = {
      selectedCoreValueIds: ["1", "custom-one"],
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
        { id: "2", label: "Accountability", state: "unselected" },
        { id: "custom-one", label: "Resilience", state: "selected" },
      ],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(
      rowsWith({ Values: ["Accessibility", "Resilience"] }),
    );
  });

  it("lists values in the order of the values step, not last picked first", () => {
    const rows = [
      { id: "trust", label: "Trust" },
      { id: "consent", label: "Consent" },
      { id: "custom-one", label: "Tool care" },
    ];
    expect(
      buildFinalReviewCategoriesFromState(
        {
          selectedCoreValueIds: rows.map(({ id }) => id),
          coreValuesChipsSnapshot: rows.map((row) => ({
            ...row,
            state: "selected",
          })),
        },
        NAMES,
      ),
    ).toEqual(rowsWith({ Values: ["Tool care", "Consent", "Trust"] }));
  });

  it("drops unknown ids silently instead of inserting empty labels", () => {
    const state: CreateFlowState = {
      selectedCommunicationMethodIds: ["signal", "bogus-id"],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(rowsWith({ Communication: ["Signal"] }));
  });

  it("resolves user-authored method ids from customMethodCardMetaById", () => {
    const customId = "00000000-0000-4000-8000-000000000001";
    const state: CreateFlowState = {
      selectedCommunicationMethodIds: ["signal", customId],
      customMethodCardMetaById: {
        [customId]: { label: "Our Slack Ritual", supportText: "desc" },
      },
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    const comm = rows.find((r) => r.name === "Communication");
    expect(comm?.chips).toEqual(["Signal", "Our Slack Ritual"]);
  });

  it("shows the name a community gave a library card", () => {
    const rows = buildFinalReviewCategoriesFromState(
      {
        selectedCommunicationMethodIds: ["signal"],
        customMethodCardMetaById: {
          signal: { label: "Our phone tree", supportText: "" },
        },
      },
      NAMES,
    );
    expect(rows).toEqual(rowsWith({ Communication: ["Our phone tree"] }));
  });

  it("dedupes repeated labels from duplicate ids", () => {
    const state: CreateFlowState = {
      selectedCommunicationMethodIds: ["signal", "signal"],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(rowsWith({ Communication: ["Signal"] }));
  });

  it("uses section titles for method facets when selections were cleared (use-without-changes)", () => {
    const state: CreateFlowState = {
      sections: [
        {
          categoryName: "Values",
          entries: [
            { title: "Consciousness", body: "…" },
            { title: "Ecology", body: "…" },
          ],
        },
        {
          categoryName: "Communication",
          entries: [{ title: "Signal", body: "…" }],
        },
      ],
      selectedCommunicationMethodIds: [],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(
      rowsWith({
        Values: ["Consciousness", "Ecology"],
        Communication: ["Signal"],
      }),
    );
  });

  it("when sections exist but facet selections are set, matches publish pickMethodIds (state wins)", () => {
    const state: CreateFlowState = {
      sections: [
        {
          categoryName: "Communication",
          entries: [{ title: "Signal", body: "…" }],
        },
      ],
      selectedCommunicationMethodIds: ["in-person-meetings"],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(
      rowsWith({ Communication: ["In-person meetings"] }),
    );
  });

  it("shows custom communication chips when sections exist and selections include a UUID", () => {
    const customId = "00000000-0000-4000-8000-000000000099";
    const state: CreateFlowState = {
      sections: [
        {
          categoryName: "Communication",
          entries: [{ title: "Signal", body: "…" }],
        },
      ],
      selectedCommunicationMethodIds: ["signal", customId],
      customMethodCardMetaById: {
        [customId]: { label: "Garden IRC", supportText: "x" },
      },
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    const comm = rows.find((r) => r.name === "Communication");
    expect(comm?.chips).toEqual(["Signal", "Garden IRC"]);
  });

  it("prepends a Values row from coreValuesChipsSnapshot when sections lack one", () => {
    const state: CreateFlowState = {
      sections: [
        {
          categoryName: "Communication",
          entries: [{ title: "Signal", body: "…" }],
        },
      ],
      selectedCoreValueIds: ["1"],
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
      ],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(
      rowsWith({
        Values: ["Accessibility"],
        Communication: ["Signal"],
      }),
    );
  });

  it("prefers the chip snapshot over a duplicated Values section in sections", () => {
    // The use-without-changes handler now strips Values from `sections` and
    // seeds the snapshot, but legacy drafts persisted before that fix can
    // still arrive here with both sources present. The snapshot wins so the
    // final-review chip modal can attach edits via the per-chip id.
    const state: CreateFlowState = {
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Consciousness", body: "…" }],
        },
      ],
      selectedCoreValueIds: ["1"],
      coreValuesChipsSnapshot: [
        { id: "1", label: "Accessibility", state: "selected" },
      ],
    };
    const rows = buildFinalReviewCategoriesFromState(state, NAMES);
    expect(rows).toEqual(rowsWith({ Values: ["Accessibility"] }));
  });
});
