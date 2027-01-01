import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deckData } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import { DECK_IDS } from "../../lib/create/deckTypes";
import { toAnswers, type ReviewProfile } from "../../lib/create/reviewProfiles";

const ROOT = path.resolve(__dirname, "..", "..");
const standIns = JSON.parse(
  readFileSync(
    path.join(ROOT, "data/create/profiles/stand-in-profiles.json"),
    "utf8",
  ),
) as ReviewProfile[];

const JOB_DECK = {
  big: "decisionApproaches",
  roles: "decisionApproaches",
  joining: "membership",
  levels: "membership",
  formal: "conflictManagement",
  meetings: "communication",
} as const;

describe("stand-in profiles", () => {
  it("are marked stand-in and carry no group names", () => {
    expect(standIns).toHaveLength(25);
    for (const profile of standIns) {
      expect(profile.standIn).toBe(true);
      expect(profile.id.startsWith("standin-")).toBe(true);
    }
    expect(JSON.stringify(standIns)).not.toMatch(/[A-Z][a-z]+ [A-Z][a-z]+/);
  });

  it("match the expected picks", () => {
    for (const profile of standIns) {
      const answers = toAnswers(profile);
      const expectPicks = profile.expect;
      expect(expectPicks, profile.id).toBeTruthy();
      for (const job of Object.keys(JOB_DECK) as (keyof typeof JOB_DECK)[]) {
        const wanted = expectPicks![job];
        const pick = recommendDeck(
          deckData(JOB_DECK[job]),
          answers,
        ).recommended.find(
          (card) => card.job === job && card.tier !== "answers",
        );
        expect(pick?.id, `${profile.id} ${job}`).toBe(wanted);
      }
      const added = DECK_IDS.flatMap((deck) =>
        recommendDeck(deckData(deck), answers).recommended.filter(
          (card) => card.tier === "answers",
        ),
      ).map((card) => card.id);
      expect(added, `${profile.id} added`).toEqual(expectPicks!.added ?? []);
    }
  });
});
