import { describe, expect, it } from "vitest";
import { plainPlaceName, regionFit } from "../../lib/server/placeNames";

describe("plainPlaceName", () => {
  it.each([
    ["  São Paulo ", "sao paulo"],
    ["ZÜRICH", "zurich"],
    ["Łódź", "lodz"],
    ["Coeur d'Alene", "coeur dalene"],
    ["Coeur d’Alene", "coeur dalene"],
    ["Winston-Salem", "winston salem"],
    ["St. Louis", "saint louis"],
    ["Port St. Lucie", "port saint lucie"],
    ["Ft Collins", "fort collins"],
    ["Mt. Vernon", "mount vernon"],
    ["東京", "東京"],
    ["%_\\\u0000", ""],
  ])("reads %s as %s", (typed, plain) => {
    expect(plainPlaceName(typed)).toBe(plain);
  });

  it("leaves a word that only begins like a short one", () => {
    expect(plainPlaceName("St")).toBe("st");
    expect(plainPlaceName("Stockholm")).toBe("stockholm");
  });
});

describe("regionFit", () => {
  const fernhill = {
    county: "Alder County",
    state: "Colorado",
    country: "United States",
  };

  it.each([
    "co",
    "colorado",
    "usa",
    "united states",
    "co usa",
    "alder county",
    "alder county co",
    "alder county colorado united states",
  ])("fits %s whole", (region) => {
    expect(regionFit(region, fernhill)).toBe("whole");
  });

  it("fits words that are not finished yet in part", () => {
    expect(regionFit("colo", fernhill)).toBe("part");
    expect(regionFit("alder", fernhill)).toBe("part");
  });

  it("fits a state itself to its country, not to its own name", () => {
    const state = { ...fernhill, name: "Colorado", county: null };
    expect(regionFit("usa", state)).toBe("whole");
    expect(regionFit("co", state)).toBeNull();
    expect(regionFit("co", { ...state, name: "Fernhill" })).toBe("whole");
  });

  it("does not fit another region", () => {
    expect(regionFit("oregon", fernhill)).toBeNull();
    expect(regionFit("colorado springs", fernhill)).toBeNull();
  });

  it("knows no US state letters in another country", () => {
    const abroad = { county: null, state: "Maine", country: "France" };
    expect(regionFit("me", abroad)).toBeNull();
    expect(regionFit("me", { ...abroad, country: "United States" })).toBe(
      "whole",
    );
  });
});
