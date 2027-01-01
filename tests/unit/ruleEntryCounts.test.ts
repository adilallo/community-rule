import { describe, expect, it } from "vitest";
import completedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import { ruleEntryCounts } from "../../lib/create/ruleEntryCounts";

const section = (categoryName: string, ...titles: string[]) => ({
  categoryName,
  entries: titles.map((title) => ({ title, body: "As agreed." })),
});
const method = (label: string) => ({ id: "own", label, sections: {} });
const value = (label: string) => ({ chipId: label, label });

const documents: [string, unknown][] = [
  ...Object.entries(completedRules).map(
    ([name, { document }]): [string, unknown] => [name, document],
  ),
  ["no document", null],
  ["an empty document", {}],
  [
    "sections that no Rule prints",
    {
      sections: [
        section("Overview", "About us"),
        section("Shared terms", "Member"),
        section("Membership", "Open admission"),
      ],
    },
  ],
  [
    "a group of the community's own, twice",
    { sections: [section("Kitchen", "Keys"), section("Kitchen", "Fridge")] },
  ],
  [
    "stored values beside an older Values section",
    {
      sections: [section("Values", "Care", "Share", "Listen")],
      coreValues: [value("Care"), value(" "), value("Trust"), null],
    },
  ],
  [
    "an older Values section alone",
    { sections: [section("Values", "Care", "Share")], coreValues: [] },
  ],
  [
    "picked methods beside older sections",
    {
      sections: [
        section("Communication", "Signal", "Email"),
        section("Membership", "Open admission"),
      ],
      methodSelections: {
        communication: [method("Signal"), method("Slack"), method("")],
        membership: [],
        decisionApproaches: [method("Lazy consensus")],
        conflictManagement: [method("Conflict ladder")],
      },
    },
  ],
  [
    "entries that cannot be read",
    {
      sections: [
        { categoryName: "Membership", entries: [{ title: "" }] },
        { categoryName: "Communication" },
        "Values",
      ],
    },
  ],
];

describe("ruleEntryCounts", () => {
  it.each(documents)("counts what the Rule prints: %s", (_name, document) => {
    const printed = parsePublishedDocumentForCommunityRuleDisplay(document);
    const count = (isValues: boolean) =>
      printed
        .filter((each) => (each.categoryName === "Values") === isValues)
        .reduce((sum, { entries }) => sum + entries.length, 0);

    expect(ruleEntryCounts(document)).toEqual({
      values: count(true),
      cards: count(false),
    });
  });

  it("finds something to count in every case study", () => {
    for (const { document } of Object.values(completedRules)) {
      const { values, cards } = ruleEntryCounts(document);
      expect(values).toBeGreaterThan(0);
      expect(cards).toBeGreaterThan(0);
    }
  });
});
