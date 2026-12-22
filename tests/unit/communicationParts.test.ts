import { describe, expect, it } from "vitest";
import {
  communicationPartLabel,
  communicationPartsCoveredByCards,
  communicationPartsForCard,
} from "../../lib/create/communicationParts";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.communication.parts;

describe("communicationParts", () => {
  it("maps Signal to Chat and Records about people to Records", () => {
    expect(communicationPartsForCard("signal")).toEqual(["chat"]);
    expect(communicationPartLabel(communicationPartsForCard("signal"), copy)).toBe(
      "Chat",
    );
    expect(communicationPartsForCard("records-about-people")).toEqual([
      "records",
    ]);
    expect(
      communicationPartLabel(
        communicationPartsForCard("code-of-conduct"),
        copy,
      ),
    ).toBe("Chat and meetings");
    expect(communicationPartsForCard("accounts-and-keys")).toEqual(["keys"]);
    expect(communicationPartsForCard("how-we-run-meetings")).toEqual([
      "meetings",
    ]);
  });

  it("marks Chat when Signal is picked and clears it when none are picked", () => {
    expect(communicationPartsCoveredByCards(["signal"])).toEqual(["chat"]);
    expect(communicationPartsCoveredByCards([])).toEqual([]);
  });
});
