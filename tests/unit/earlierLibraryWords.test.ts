import { describe, expect, it } from "vitest";
import earlierWords from "../../data/create/customRule/_earlierWords.json";
import {
  earlierWordsHash,
  isEarlierAgreementText,
  isEarlierValueText,
} from "../../lib/create/earlierLibraryWords";
import { SAVED_CORE_VALUES } from "../../lib/create/savedCoreValues";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";
import earlier from "../fixtures/earlierLibraryWords.json";
import libraryBeforePlainWords from "../fixtures/libraryBeforePlainWords.json";

type Group = Parameters<typeof earlierWordsHash>[0];
type Words = string | string[];

const DECKS = {
  communication: communication.methods,
  membership: membership.methods,
  decisionApproaches: decisionApproaches.methods,
  conflictManagement: conflictManagement.methods,
} as const;

/** Every text the library had before, with the part it stood in. */
const EARLIER: [group: Group, id: string, field: string, words: Words][] = [
  ...[
    libraryBeforePlainWords,
    earlier.beforeRecallShare,
    earlier.beforeRecallSteps,
    earlier.beforeLargeGroups,
    earlier.beforeEightAgreements,
  ]
    .flatMap((library) => Object.entries(library))
    .flatMap(([group, cards]) =>
      Object.entries(cards as Record<string, Record<string, Words>>).flatMap(
        ([id, parts]) =>
          Object.entries(parts).map(
            ([field, words]): [Group, string, string, Words] => [
              group as Group,
              id,
              field,
              words,
            ],
          ),
      ),
    ),
  ...Object.entries(earlier.valueMeanings).map(
    ([id, meaning]): [Group, string, string, Words] => [
      "coreValues",
      id,
      "meaning",
      meaning,
    ],
  ),
  ...earlier.fairPayMeanings.map((meaning): [Group, string, string, Words] => [
    "coreValues",
    "fair-pay",
    "meaning",
    meaning,
  ]),
  [
    "decisionApproaches",
    "supermajority-rule",
    "corePrinciple",
    earlier.supermajorityCorePrinciple,
  ],
];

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

describe("the library's earlier texts", () => {
  it("are all known, and nothing else is", () => {
    const hashes = EARLIER.map((part) => earlierWordsHash(...part));
    expect([...new Set(hashes)].sort()).toEqual(earlierWords);
  });

  it("each belong to a part whose text is another one today", () => {
    for (const [group, methods] of Object.entries(DECKS)) {
      for (const { id, supportText, sections } of methods) {
        for (const [field, today] of Object.entries({
          supportText,
          ...sections,
        })) {
          expect(
            isEarlierAgreementText(
              group as keyof typeof DECKS,
              id,
              field,
              today,
            ),
            `${id} ${field}`,
          ).toBe(false);
        }
      }
    }
    for (const { id, meaning, signals } of SAVED_CORE_VALUES) {
      expect(isEarlierValueText(id, "meaning", meaning), id).toBe(false);
      expect(isEarlierValueText(id, "signals", signals), id).toBe(false);
    }
  });

  it("of a value count only under that value", () => {
    const { accessibility } = earlier.valueMeanings;
    expect(isEarlierValueText("accessibility", "meaning", accessibility)).toBe(
      true,
    );
    for (const id of ["accountability", "a-value-of-their-own", null]) {
      expect(isEarlierValueText(id, "meaning", accessibility)).toBe(false);
    }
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
    [
      "conflictManagement",
      "legal-action",
      "supportText",
      earlier.beforeLargeGroups.conflictManagement["legal-action"].supportText,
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
