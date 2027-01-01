import { describe, expect, it } from "vitest";
import communicationMarks from "../../data/create/customRule/communication.json";
import conflictManagementMarks from "../../data/create/customRule/conflictManagement.json";
import decisionApproachesMarks from "../../data/create/customRule/decisionApproaches.json";
import membershipMarks from "../../data/create/customRule/membership.json";
import { DECK_IDS } from "../../lib/create/deckTypes";
import communication from "../../messages/en/create/customRule/communication.json";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";

const DECKS = {
  communication,
  membership,
  decisionApproaches,
  conflictManagement,
};

const MARKS: Record<
  keyof typeof DECKS,
  Record<string, { orgType: Record<string, boolean> }>
> = {
  communication: communicationMarks,
  membership: membershipMarks,
  decisionApproaches: decisionApproachesMarks,
  conflictManagement: conflictManagementMarks,
};

/** Things only some kinds of group have. It finds these words and no others. */
const ONE_KIND_WORDS =
  /\b(aid|housing|utilit(?:y|ies)|volunteers?|wages?|payroll|tokens?|wallets?|repositor(?:y|ies)|patronage)\b/i;
const CONDITION = /\b(if|when|where|whenever|unless)\b/i;

/** Approved wording. */
const APPROVED: Record<string, string[]> = {
  "accounts-and-keys": [
    "Any bank account or shared wallet follows our rules for shared money.",
  ],
  "volunteers-and-core-members": [
    "Volunteers are everyone who takes part, and they can do any open task, join working groups and speak at any meeting.",
    "Core members are volunteers who have taken on more.",
    "A volunteer who has taken part for one season of three months can ask to join the core.",
    "Having two kinds of members can turn into a ranking, so the core is open to every volunteer on the same terms.",
    "Volunteers do the work, and core members who take part every month also hold keys and make the big decisions.",
  ],
  "requirements-for-some-roles": [
    "Until we list our own, the only such roles are medical care beyond basic first aid and any role the law limits to adults, and members under eighteen do not take them.",
  ],
  "ending-a-membership": [
    "Nobody there is locked out or has utilities cut.",
    "This does not apply to anyone who holds an account, a member share or a token with us.",
  ],
  "leave-and-return": [
    "This does not apply to anyone who holds an account, a member share or a token with us.",
  ],
  "paid-staff": [
    "Some member-run groups hire a coordinator or a few workers so the work does not rest on volunteers alone.",
  ],
  "a-voice-for-people-without-a-vote": [
    "This covers everyone who works with us without a vote, such as staff, volunteers, contributors, contractors and candidates.",
    "Nobody loses work, shifts, pay or aid for speaking up.",
  ],
  "two-person-sign-off": [
    "A shared account or wallet set to need several signers counts as sign-off.",
  ],
  "shared-money": [
    "Shared money is kept in an account or a shared wallet in the group’s name, or with a fiscal sponsor, a nonprofit that holds money for groups.",
  ],
  "spending-limits": [
    "A group with a budget, a payroll or a treasury sets its own.",
    "A cost the group has already approved, such as rent, wages or hosting, needs no new decision each time it comes due.",
  ],
  "decisions-about-one-person": [
    "Decisions about one person, such as their aid, health, pay, legal situation or need for an accommodation, go to the smallest circle that can make them well.",
  ],
  "pay-and-hiring": [
    "We aim to pay a wage people can live on and the whole group reviews pay each year and decides on it.",
  ],
  "decide-by-formula": [
    "We agree on a formula once, such as for pay, shared surplus or aid, and apply it the same way every time.",
    "Pay scales, how a co-op shares its surplus, which aid requests are met first and rules written into code are all formulas.",
  ],
  "conflict-ladder": [
    "Someone whose pay, shifts, membership or aid the other controls can skip step one.",
  ],
  "legal-action": [
    "Nobody loses their place, roles, shifts, pay or aid for going in good faith to a lawyer, an agency, the police or a court.",
  ],
  "police-and-immigration-visits": [
    "Nobody loses their place, roles, shifts, pay or aid for acting in good faith during a visit.",
  ],
  "legal-support-for-members": [
    "Members who do our work in public, such as sharing food, giving first aid or protesting, carry risks the rest of us share.",
    "Nobody loses their place, roles, shifts, pay or aid over a citation, arrest or charge from our work.",
  ],
  "non-binding-arbitration": [
    "Nobody loses their place, shifts, pay or aid for asking for a hearing, taking part, saying no or being a witness.",
    "It does not cover anyone’s home, rent, deposit, repairs or right to stay in our housing.",
    "A pause, a removal, anyone’s aid and what this Rule means never go to an arbitrator.",
  ],
};

function isForOneKind(deck: keyof typeof DECKS, id: string): boolean {
  return Object.values(MARKS[deck][id].orgType).filter(Boolean).length < 2;
}

const lines = (sentencesById: Record<string, string[]>) =>
  Object.entries(sentencesById).flatMap(([id, sentences]) =>
    sentences.map((sentence) => `${id}: ${sentence}`),
  );

function sentencesForOneKind(): string[] {
  const found: string[] = [];
  for (const deck of DECK_IDS) {
    for (const { id, supportText, sections } of DECKS[deck].methods) {
      if (isForOneKind(deck, id)) continue;
      const sentences = [supportText, ...Object.values(sections)]
        .filter((text): text is string => typeof text === "string")
        .flatMap((text) => text.split(/(?<=[.!?”])\s+/))
        .filter((s) => ONE_KIND_WORDS.test(s) && !CONDITION.test(s));
      found.push(...lines({ [id]: sentences }));
    }
  }
  return found;
}

describe("agreements for more than one kind of group", () => {
  // A new sentence fails here: give it a condition ("If we have housing, …") or
  // list it. A sentence that left the library must leave its list too.
  it("name what only one kind has with a condition, or are listed", () => {
    expect(sentencesForOneKind().sort()).toEqual(lines(APPROVED).sort());
  });
});
