import { describe, expect, it } from "vitest";
import jobsFile from "../../data/create/customRule/_jobs.json";
import { DECK_IDS, type DeckId } from "../../lib/create/deckTypes";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
import {
  emptyQuestionsSentence,
  missingPartsFor,
  missingPartsSentence,
} from "../../lib/create/missingParts";
import messages from "../../messages/en/index";
import { missingPartsCases, OWN_CARD } from "../fixtures/missingPartsCases";

const copy = messages.create.customRule.recommendations.missingParts;
/** Where a line can break: a space, or a hyphen with no word joiner after it. */
const BREAKS = / |(?<=-)(?!\u2060)/;
const asRead = (sentence: string) =>
  sentence.replaceAll("\u00a0", " ").replaceAll("\u2060", "");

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

  it("leaves out changing this Rule only when a picked agreement has it ticked", () => {
    const left = (cardIds: string[], ticked?: string[]) =>
      missingPartsFor("decisionApproaches", cardIds, {
        "consensus-decision-making": ticked && {
          selectedApplicableScope: ticked,
        },
      });
    const consensus = ["consensus-decision-making"];
    expect(left(consensus)).toContain("changingThisRule");
    expect(left(consensus, ["Policies"])).toContain("changingThisRule");
    expect(left(consensus, ["Changing this Rule"])).not.toContain(
      "changingThisRule",
    );
    expect(left(["annual-budget"], ["Changing this Rule"])).toContain(
      "changingThisRule",
    );
  });

  it("leaves out spending only when a picked agreement has Spending over $500 ticked", () => {
    const left = (cardIds: string[], ticked?: string[]) =>
      missingPartsFor("decisionApproaches", cardIds, {
        "lazy-consensus": ticked && { selectedApplicableScope: ticked },
        [OWN_CARD]: ticked && { selectedApplicableScope: ticked },
      });
    const both = ["changingThisRule", "spending"];
    for (const card of ["lazy-consensus", OWN_CARD]) {
      expect(left([card])).toEqual(expect.arrayContaining(both));
      expect(left([card], ["Who can be a member"])).toContain("spending");
      const spending = left([card], ["Spending over $500"]);
      expect(spending).not.toContain("spending");
      expect(spending).toEqual(
        expect.arrayContaining(["changingThisRule", "money"]),
      );
      const ticked = left([card], ["Changing this Rule", "Spending over $500"]);
      for (const part of both) expect(ticked).not.toContain(part);
    }
    expect(left(["majority-rule"], ["Spending over $500"])).toContain(
      "spending",
    );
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
    ).toBe("No agreement yet for meetings or passwords.");
    expect(
      missingPartsSentence("conflictManagement", ["conflict-ladder"], copy),
    ).toBe("No agreement yet for serious cases, safety or repair.");
  });

  it("counts what a template ticks when a community customizes it", () => {
    const state = buildAppliedTemplateCreateFlowState({
      slug: "consensus",
      body: null,
      mode: "customize",
    });
    const sentence = (short: boolean) =>
      asRead(
        missingPartsSentence(
          "decisionApproaches",
          state.selectedDecisionApproachIds ?? [],
          copy,
          {
            short,
            decisionDetailsById: state.decisionApproachDetailsById,
          },
        ),
      );
    expect(sentence(false)).toBe(
      "No agreement yet for emergencies, shared money, spending or roles.",
    );
    expect(sentence(true)).toBe("No agreement yet for emergencies and 3 more.");
  });

  it("does not ask for spending after a template ticked Spending over $500", () => {
    const state = buildAppliedTemplateCreateFlowState({
      slug: "do-ocracy",
      body: null,
      mode: "customize",
    });
    const details = state.decisionApproachDetailsById ?? {};
    expect(details["lazy-consensus"].selectedApplicableScope).toContain(
      "Spending over $500",
    );
    expect(
      missingPartsSentence(
        "decisionApproaches",
        state.selectedDecisionApproachIds ?? [],
        copy,
        { decisionDetailsById: details },
      ),
    ).not.toContain("spending");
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

  it.each([
    [
      "conflictManagement",
      ["conflict-ladder"],
      "No agreement yet for serious cases, safety or repair.",
    ],
    [
      "decisionApproaches",
      ["when-to-ask-the-group", "lazy-consensus", "changing-this-rule"],
      "No agreement yet for emergencies and 3 more.",
    ],
    [
      "communication",
      ["signal", OWN_CARD],
      "Check that yours covers meetings, records and passwords.",
    ],
    [
      "communication",
      [OWN_CARD],
      "Check that yours covers your group chat and 3 more.",
    ],
  ] as const)(
    "on a phone, %s with %s names the parts or counts them",
    (deck, cardIds, sentence) => {
      const short = missingPartsSentence(deck, cardIds, copy, { short: true });
      expect(asRead(short)).toBe(sentence);
    },
  );

  it("on a phone breaks only before a list of 33 characters or fewer, whatever is missing", () => {
    const cases = missingPartsCases();
    for (const deck of DECK_IDS) {
      const parts = missingPartsFor(deck, []).length;
      const combinations = new Set(
        cases
          .filter((one) => one.deck === deck)
          .map(({ missing }) => missing.join()),
      );
      expect(combinations.size).toBe(2 ** parts - 1);
    }
    for (const { deck, missing, short } of cases) {
      const [lead, list, ...rest] = short.split(BREAKS);
      expect(rest).toEqual([]);
      expect(asRead(lead)).toMatch(
        /^(No agreement yet for|Check that yours covers)$/,
      );
      const names = missing.map((part) => copy.parts[deck][part]);
      const word = asRead(lead).startsWith("No") ? "or" : "and";
      const all = `${names.slice(0, -1).join(", ")}${names.length > 1 ? ` ${word} ` : ""}${names.at(-1)}.`;
      expect(asRead(list)).toBe(
        all.length <= 33 ? all : `${names[0]} and ${names.length - 1} more.`,
      );
      expect(asRead(list).length).toBeLessThanOrEqual(33);
    }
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

  it("on a phone follows the same rule", () => {
    const short = (...decks: DeckId[]) =>
      emptyQuestionsSentence(decks, copy, { short: true });
    expect(asRead(short("communication", "decisionApproaches"))).toBe(
      "No agreement yet for communication or decision-making.",
    );
    expect(asRead(short("communication", "conflictManagement"))).toBe(
      "No agreement yet for communication and 1 more.",
    );
    expect(short("decisionApproaches").split(BREAKS)).toHaveLength(2);
  });
});
