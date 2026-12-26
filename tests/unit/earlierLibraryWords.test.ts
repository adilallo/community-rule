import { describe, expect, it } from "vitest";
import {
  earlierAgreementTexts,
  earlierValueMeanings,
  isEarlierAgreementText,
} from "../../lib/create/earlierLibraryWords";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";
import { SAVED_CORE_VALUES } from "../../lib/create/savedCoreValues";
import earlier from "../fixtures/earlierLibraryWords.json";

describe("the library's value texts", () => {
  it("say what the value means and name no other value it pulls against", () => {
    for (const { label, meaning } of coreValues.values) {
      expect(meaning, label).not.toMatch(/We acknowledge a tension with/);
      expect(meaning, label).not.toMatch(/ {2}|^\s|\s$/);
      expect(meaning, label).toMatch(/\.$/);
      expect(meaning.length, label).toBeGreaterThan(80);
    }
  });
});

describe("the library's earlier value texts", () => {
  it("are known word for word, each under its own value", () => {
    const known = SAVED_CORE_VALUES.filter(({ id, meaning }) => {
      const earlierMeanings = earlierValueMeanings(id);
      expect(earlierMeanings ?? [], id).not.toContain(meaning);
      return earlierMeanings;
    });
    expect(known).toHaveLength(72);
    for (const [id, meaning] of Object.entries(earlier.valueMeanings)) {
      expect(earlierValueMeanings(id), id).toContain(meaning);
    }
    expect(earlierValueMeanings("fair-pay")).toEqual(earlier.fairPayMeanings);
  });

  it.each(["community-care", "a-value-of-their-own", null])(
    "are not made up for %s",
    (id) => {
      expect(earlierValueMeanings(id)).toBeUndefined();
    },
  );
});

describe("the library's earlier agreement texts", () => {
  const DECKS = [
    ["communication", communication.methods],
    ["membership", membership.methods],
    ["decisionApproaches", decisionApproaches.methods],
    ["conflictManagement", conflictManagement.methods],
  ] as const;

  it("each belong to a part whose text is another one today", () => {
    let count = 0;
    for (const [group, methods] of DECKS) {
      for (const { id, supportText, sections } of methods) {
        for (const [field, today] of Object.entries({
          supportText,
          ...sections,
        })) {
          const texts = earlierAgreementTexts(group, id, field);
          count += texts.length;
          expect(texts, `${id} ${field}`).not.toContain(today);
          expect(isEarlierAgreementText(group, id, field, today)).toBe(false);
        }
      }
    }
    // One more is a scope list, which is not a text.
    expect(count).toBe(138);
  });

  it.each([
    ["communication", "signal", "logisticsAdmin", earlier.signalLogistics],
    [
      "membership",
      "ending-a-membership",
      "supportText",
      earlier.endingAMembershipSummary,
    ],
    [
      "decisionApproaches",
      "petition-and-referendum",
      "stepByStepInstructions",
      earlier.petitionSteps,
    ],
    [
      "conflictManagement",
      "safety-lead",
      "corePrinciple",
      earlier.safetyLeadCorePrinciple,
    ],
  ] as const)(
    "in %s, %s, %s count only whole and in their own place",
    (group, id, field, text) => {
      expect(isEarlierAgreementText(group, id, field, text)).toBe(true);
      expect(isEarlierAgreementText(group, id, field, `${text} Ours.`)).toBe(
        false,
      );
      expect(isEarlierAgreementText(group, id, field, text.slice(0, -1))).toBe(
        false,
      );
      expect(isEarlierAgreementText(group, id, "expectations", text)).toBe(
        false,
      );
      expect(isEarlierAgreementText(group, "another-one", field, text)).toBe(
        false,
      );
    },
  );

  it("know a scope list in any order, and only with every scope", () => {
    const known = (cardId: string, scopes: string[]) =>
      isEarlierAgreementText(
        "decisionApproaches",
        cardId,
        "applicableScope",
        scopes,
      );
    const [first, ...rest] = earlier.emergencyScopes;
    expect(known("emergency-decisions", [...rest, first])).toBe(true);
    expect(known("emergency-decisions", rest)).toBe(false);
    expect(known("emergency-decisions", [first, ...rest, "Floods"])).toBe(
      false,
    );
    expect(known("majority-rule", earlier.emergencyScopes)).toBe(false);
  });
});
