import { describe, expect, it } from "vitest";
import {
  findCoreValueByName,
  matchCoreValues,
} from "../../lib/create/coreValueSearch";
import coreValues from "../../messages/en/create/customRule/coreValues.json";

const deck = coreValues.values;

describe("matchCoreValues", () => {
  it("leaves only Restorative justice for rest", () => {
    expect(matchCoreValues(deck, "rest").map((value) => value.label)).toEqual([
      "Restorative justice",
    ]);
  });

  it("matches the middle of a name, in any case, ignoring outer spaces", () => {
    expect(matchCoreValues(deck, "  JUSTICE ").map((value) => value.id)).toContain(
      "restorative-justice",
    );
  });

  it("keeps every value for empty text and none for unknown text", () => {
    expect(matchCoreValues(deck, "  ")).toHaveLength(deck.length);
    expect(matchCoreValues(deck, "zzz")).toEqual([]);
  });
});

describe("findCoreValueByName", () => {
  it("finds no value called Rest, so Add is offered", () => {
    expect(findCoreValueByName(deck, "rest")).toBeUndefined();
  });

  it("finds a listed or typed value whatever its case and spacing", () => {
    expect(findCoreValueByName(deck, " restorative  JUSTICE ")?.id).toBe(
      "restorative-justice",
    );
    expect(
      findCoreValueByName([...deck, { id: "own-1", label: "Rest" }], "rest"),
    ).toEqual({ id: "own-1", label: "Rest" });
  });
});
