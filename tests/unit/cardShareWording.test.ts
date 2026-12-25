import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import membership from "../../messages/en/create/customRule/membership.json";

const REPO_ROOT = path.resolve(__dirname, "..", "..");

const cardTextFiles = [
  "messages/en/create/customRule",
  "data/create/customRule",
  "data/templates",
].flatMap((folder) =>
  readdirSync(path.join(REPO_ROOT, folder), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.join(folder, file)),
);

const cards = [conflictManagement, decisionApproaches, membership].flatMap(
  (deck) =>
    (deck.methods as { id: string; sections: object }[]).map((card) => ({
      id: card.id,
      text: JSON.stringify(card.sections),
    })),
);

describe("shares and turnout in card text", () => {
  it.each(cardTextFiles)("are spelled out in %s", (file) => {
    expect(readFileSync(path.join(REPO_ROOT, file), "utf8")).not.toMatch(
      /our supermajority share|our quorum/i,
    );
  });

  it("come with one turnout on every card that asks for three quarters", () => {
    const asking = cards.filter(({ text }) => text.includes("three quarters"));
    expect(asking.map(({ id }) => id)).toContain("changing-this-rule");
    for (const { id, text } of asking) {
      const turnouts =
        text.match(
          /a tenth (is enough|in a group|when over)|a quarter of active members vote/g,
        ) ?? [];
      expect(turnouts, id).toHaveLength(1);
    }
  });
});
