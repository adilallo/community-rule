import { describe, expect, it } from "vitest";
import jobsFile from "../../data/create/customRule/_jobs.json";
import { DECK_IDS } from "../../lib/create/deckTypes";
import {
  emptyQuestionsSentence,
  missingPartsFor,
  missingPartsSentence,
} from "../../lib/create/missingParts";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.recommendations.missingParts;
const OWN_CARD = "8f0e6a52-6c0e-4b53-9a43-0b7f1f1f2a11";

describe("missingPartsFor", () => {
  it.each([
    ["communication", "code-of-conduct", ["records", "passwords"]],
    [
      "communication",
      "records-about-people",
      ["chat", "meetings", "passwords"],
    ],
    ["membership", "orientation", ["joining", "leaving"]],
    [
      "conflictManagement",
      "conflict-ladder",
      ["seriousCases", "safety", "repair"],
    ],
    [
      "decisionApproaches",
      "annual-budget",
      ["everyday", "big", "changingThisRule", "emergencies", "roles"],
    ],
  ] as const)(
    "on %s, %s leaves the parts it does not cover",
    (deck, card, left) => {
      expect(missingPartsFor(deck, [card])).toEqual(left);
    },
  );

  it("covers no part with a card whose job names none", () => {
    const police = Object.entries(jobsFile.decks.conflictManagement.cards).find(
      ([, card]) => card.job === "police",
    );
    expect(missingPartsFor("conflictManagement", [police![0]])).toHaveLength(4);
  });

  it("has words for every part, and each part can be covered by a library card", () => {
    for (const deck of DECK_IDS) {
      expect(missingPartsFor(deck, [])).toEqual(Object.keys(copy.parts[deck]));
      expect(
        missingPartsFor(deck, Object.keys(jobsFile.decks[deck].cards)),
      ).toEqual([]);
    }
  });
});

describe("missingPartsSentence", () => {
  it("says nothing before the first pick or once every part has a card", () => {
    expect(missingPartsSentence("membership", [], copy)).toBe("");
    expect(
      missingPartsSentence(
        "membership",
        ["open-admission", "orientation", "leave-and-return"],
        copy,
      ),
    ).toBe("");
  });

  it("joins one, two and three parts", () => {
    expect(
      missingPartsSentence(
        "membership",
        ["open-admission", "orientation"],
        copy,
      ),
    ).toBe("No agreement yet for leaving.");
    expect(
      missingPartsSentence(
        "communication",
        ["signal", "records-about-people"],
        copy,
      ),
    ).toBe("No agreement yet for meetings or who holds the passwords.");
    expect(
      missingPartsSentence("conflictManagement", ["conflict-ladder"], copy),
    ).toBe("No agreement yet for serious cases, safety or repair.");
  });

  it("asks a community to check its own card", () => {
    expect(
      missingPartsSentence(
        "communication",
        ["signal", "accounts-and-keys", OWN_CARD],
        copy,
      ),
    ).toBe("Check that your own agreement covers meetings and records.");
  });

  it("names three and counts the rest when short and more than four are missing", () => {
    const six = ["when-to-ask-the-group"];
    expect(
      missingPartsSentence("decisionApproaches", six, copy, { short: true }),
    ).toBe(
      "No agreement yet for big decisions, changing this Rule, emergencies and 3 more.",
    );
    expect(missingPartsSentence("decisionApproaches", six, copy)).toBe(
      "No agreement yet for big decisions, changing this Rule, emergencies, shared money, spending or roles.",
    );
    const four = [...six, "lazy-consensus", "changing-this-rule"];
    expect(
      missingPartsSentence("decisionApproaches", four, copy, { short: true }),
    ).toBe("No agreement yet for emergencies, shared money, spending or roles.");
  });
});

describe("emptyQuestionsSentence", () => {
  it("names each question with no card", () => {
    expect(emptyQuestionsSentence([], copy)).toBe("");
    expect(emptyQuestionsSentence(["membership"], copy)).toBe(
      "No agreement yet for membership.",
    );
    expect(
      emptyQuestionsSentence(["communication", "decisionApproaches"], copy),
    ).toBe("No agreement yet for communication or decision-making.");
  });
});
