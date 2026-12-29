import { describe, expect, it } from "vitest";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { answersVersion, givenAnswers } from "../../lib/create/finishedAnswers";
import { publishedRuleVersion } from "../../lib/create/publishedRuleVersion";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";

const RULE = {
  id: "rule-1",
  title: "Fern Street Garden",
  summary: "We grow food on a shared lot.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
    surfaceColor: "#e8f0dc",
  },
};
const version = publishedRuleVersion(RULE);

describe("publishedRuleVersion", () => {
  it("does not change with what the server or a browser does to the same Rule", () => {
    const { coreValues } = RULE.document;
    expect(
      publishedRuleVersion({
        title: " Fern Street Garden ",
        summary: "We grow food on a shared lot. ",
        document: {
          surfaceColor: "#e8f0dd",
          orgType: "garden",
          communityLocation: "Denver",
          howToSuggestChanges: "Tell Maya at the Sunday meeting.",
          coreValues: coreValues.map(({ chipId, label, meaning, signals }) => ({
            signals,
            meaning,
            label,
            chipId,
          })),
        },
      }),
    ).toBe(version);
    expect(publishedRuleVersion({ ...RULE, summary: "" })).toBe(
      publishedRuleVersion({ ...RULE, summary: null }),
    );
  });

  it.each([
    ["title", { ...RULE, title: "Fern Street Farm" }],
    ["description", { ...RULE, summary: "We grow food." }],
    ["words", { ...RULE, document: { ...RULE.document, coreValues: [] } }],
  ])("changes with the %s", (_name, changed) => {
    expect(publishedRuleVersion(changed)).not.toBe(version);
  });
});

describe("the version an edit carries", () => {
  const edit = createFlowStateFromPublishedRule(RULE);

  it("names what the Rule said, and fits into a saved draft", () => {
    expect(edit.editingRuleVersion).toBe(version);
    const sent = createFlowStateSchema.parse(JSON.parse(JSON.stringify(edit)));
    expect(sent.editingRuleVersion).toBe(version);
  });

  it("is no answer", () => {
    const later = { ...edit, editingRuleVersion: "later" };
    expect(givenAnswers(edit)).not.toHaveProperty("editingRuleVersion");
    expect(answersVersion(later)).toBe(answersVersion(edit));
  });

  it("never reaches the Rule, so no export or copy has it either", () => {
    const payload = buildPublishPayload(edit);
    expect(payload.ok).toBe(true);
    expect(JSON.stringify(payload)).not.toContain(version);
    expect(JSON.stringify(payload)).not.toContain("editingRuleVersion");
  });
});
