import { describe, expect, it } from "vitest";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../lib/create/publishedDocumentToDisplaySections";
import {
  buildPrintableRuleHtmlDocument,
  exportStoredRuleAsMarkdown,
} from "../../lib/create/ruleExport";
import { buildRuleExportDocument } from "../../lib/create/ruleExportModel";
import { buildAdoptedTeamRule } from "../../lib/create/teamRule";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";
import useCases from "../../messages/en/pages/useCasesCompletedRules.json";
import templateChips from "../../data/templates/templateChips.json";
import earlier from "../fixtures/earlierLibraryWords.json";

const RETIRED =
  /it breaks when|it pulls against|to us, this means|legal hold|a decision of the whole group/i;

const origin = "https://communityrule.info";

/** Every text in a value, so a new field is read without naming it here. */
function texts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(texts);
}

const LIBRARY: Array<{ label: string }> = [
  ...communication.methods,
  ...membership.methods,
  ...decisionApproaches.methods,
  ...conflictManagement.methods,
  ...coreValues.values,
];

it.each(LIBRARY.map((entry) => [entry.label, entry] as const))(
  "%s is in plain words",
  (_label, entry) => {
    for (const text of texts(entry)) expect(text).not.toMatch(RETIRED);
  },
);

describe.each(Object.keys(templateChips.templates))(
  "the %s template",
  (slug) => {
    const state = buildAppliedTemplateCreateFlowState({
      slug,
      body: { sections: [] },
      mode: "useWithoutChanges",
      identity: { title: "Oak Park Commons" },
    });
    const published = buildPublishPayload(state);
    if (published.ok === false) throw new Error(published.error);
    const document = JSON.parse(JSON.stringify(published.document)) as Record<
      string,
      unknown
    >;

    it("opens with every agreement and value filled in", () => {
      const opened = [
        [communication, state.communicationMethodDetailsById],
        [membership, state.membershipMethodDetailsById],
        [decisionApproaches, state.decisionApproachDetailsById],
        [conflictManagement, state.conflictManagementDetailsById],
      ] as const;
      let agreements = 0;
      for (const [{ methods }, details] of opened) {
        for (const [id, fields] of Object.entries(details ?? {})) {
          agreements += 1;
          const library: Record<string, unknown> =
            methods.find((method) => method.id === id)?.sections ?? {};
          expect(Object.keys(library), id).not.toHaveLength(0);
          for (const [field, words] of Object.entries(library)) {
            if (typeof words !== "string") continue;
            expect(words, `${id} ${field}`).not.toBe("");
            expect(fields, id).toHaveProperty(field, words);
          }
        }
      }
      expect(agreements).toBeGreaterThan(3);
      for (const [id, { meaning, signals }] of Object.entries(
        state.coreValueDetailsByChipId ?? {},
      )) {
        const value = coreValues.values.find((entry) => entry.id === id);
        expect(meaning, id).toBe(value?.meaning);
        expect(signals, id).toBe(value?.signals);
      }
    });

    it("prints the same plain words on the Rule, in the PDF and in Markdown", () => {
      const source = {
        id: "rule-1",
        title: "Oak Park Commons",
        summary: "We share a garden.",
        document,
        finishedAt: "2026-12-26T12:00:00.000Z",
      };
      const flat = (text: string) =>
        text
          .replace(/&#39;/g, "'")
          .replace(/<[^>]*>|\\/g, " ")
          .replace(/\s+/g, " ");
      const printed = parsePublishedDocumentForCommunityRuleDisplay(document);
      const copies = [
        // The PDF encodes its text by glyph, so read the model it is drawn from.
        flat(texts(buildRuleExportDocument(source, origin)).join(" ")),
        flat(buildPrintableRuleHtmlDocument(source, origin)),
        flat(exportStoredRuleAsMarkdown(source, origin)),
      ];
      const sentences = printed
        .flatMap(({ entries }) => entries)
        .flatMap((entry) => [
          entry.body ?? "",
          ...(entry.blocks ?? []).map(({ body }) => body),
        ])
        .flatMap((text) => text.split(/(?<=[.?!])\s+|\n/))
        .filter((sentence) => sentence.trim() !== "");
      expect(sentences.length).toBeGreaterThan(20);
      for (const sentence of sentences) {
        expect(sentence).not.toMatch(RETIRED);
        for (const copy of copies) expect(copy).toContain(flat(sentence));
      }
    });
  },
);

describe("the sentences changed since the plain words", () => {
  const sentencesOf = (text: string) => text.split(/(?<=[.?!])\s+/);
  const decks = {
    communication,
    conflictManagement,
    decisionApproaches,
    membership,
  };
  const changed = [earlier.beforeLargeGroups, earlier.beforeEightAgreements]
    .flatMap((library) => Object.entries(library))
    .flatMap(([group, cards]) =>
      Object.entries(cards as Record<string, Record<string, string>>).flatMap(
        ([id, parts]) => {
          const method = decks[group as keyof typeof decks].methods.find(
            (entry) => entry.id === id,
          )!;
          const today: Record<string, unknown> = {
            supportText: method.supportText,
            ...method.sections,
          };
          return Object.entries(parts).map(([field, before]) => {
            const now = sentencesOf(String(today[field]));
            return {
              group,
              id,
              field,
              added: now.filter((one) => !before.includes(one)),
              gone: sentencesOf(before).filter((one) => !now.includes(one)),
            };
          });
        },
      ),
    );

  it("are in every template that has the agreement", () => {
    const seen = new Set<string>();
    for (const slug of Object.keys(templateChips.templates)) {
      const published = buildPublishPayload(
        buildAppliedTemplateCreateFlowState({
          slug,
          body: { sections: [] },
          mode: "useWithoutChanges",
          identity: { title: "Oak Park Commons" },
        }),
      );
      if (published.ok === false) throw new Error(published.error);
      const printed = texts(
        parsePublishedDocumentForCommunityRuleDisplay(published.document),
      ).join("\n");
      const { methodSelections } = published.document as {
        methodSelections: Record<
          string,
          { id: string; sections: Record<string, string> }[] | undefined
        >;
      };
      for (const { group, id, field, added, gone } of changed) {
        const card = methodSelections[group]?.find((one) => one.id === id);
        if (!card || field === "supportText") continue;
        seen.add(id);
        expect(added, id).not.toHaveLength(0);
        for (const sentence of added) expect(printed, slug).toContain(sentence);
        for (const sentence of gone)
          expect(sentencesOf(card.sections[field]), slug).not.toContain(
            sentence,
          );
      }
    }
    expect([...seen].sort()).toEqual([
      "consensus-seeking-with-delegates",
      "elected-board-of-directors",
      "how-we-run-meetings",
      "legal-action",
      "one-person-decides",
      "orientation",
      "when-to-ask-the-group",
    ]);
  });

  it("left no older sentence in a sample Rule", () => {
    const samples = [
      ...Object.values(useCases).map(({ document }) => document),
      buildAdoptedTeamRule().document,
    ];
    for (const sample of samples) {
      const words = texts(sample).join("\n");
      expect(words.length).toBeGreaterThan(1000);
      for (const { gone } of changed)
        for (const sentence of gone) expect(words).not.toContain(sentence);
    }
  });
});
