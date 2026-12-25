import { describe, expect, it } from "vitest";
import {
  communityMarkLetter,
  communityMarkShape,
} from "../../lib/create/communityMark";
import { COMMUNITY_MARK_SHAPES } from "../../lib/create/communityMarkShapes";

describe("communityMarkShape", () => {
  it("gives the same name the same shape, whatever its capitals and spaces", () => {
    const shape = communityMarkShape("Juniper Street Tenants");
    expect(communityMarkShape("  juniper   STREET tenants ")).toBe(shape);
    expect(communityMarkShape("Café Commons")).toBe(
      communityMarkShape("Café Commons"),
    );
  });

  it("keeps the shapes communities already have", () => {
    expect(
      ["Juniper Street Tenants", "Harbor Tool Library", "桜の会", ""].map(
        communityMarkShape,
      ),
    ).toMatchInlineSnapshot(`
      [
        10,
        4,
        4,
        1,
      ]
    `);
  });

  it("uses all twelve shapes about equally", () => {
    expect(COMMUNITY_MARK_SHAPES).toHaveLength(12);
    const counts = new Array(COMMUNITY_MARK_SHAPES.length).fill(0);
    for (let i = 0; i < 6000; i += 1) {
      counts[communityMarkShape(`Community ${i}`)] += 1;
    }
    expect(Math.min(...counts)).toBeGreaterThan(400);
    expect(Math.max(...counts)).toBeLessThan(600);
  });
});

describe("communityMarkLetter", () => {
  it.each([
    ["juniper street tenants", "J"],
    ["  4th Street Garden", "4"],
    ["🌱 Seed Swap", "S"],
    ["👩🏽‍🌾 Growers", "G"],
    ["1️⃣ Union", "U"],
    ["ℹ️ Desk", "D"],
    ["“Quoted” Club", "Q"],
    ["桜の会", "桜"],
    ["جمعية الحي", "ج"],
    ["école ouverte", "É"],
    ["ßtraße", "ß"],
    ["𐐨𐑀 Club", "𐐀"],
    ["🌱 ✨ !!", ""],
    ["", ""],
  ])("reads %s as %s", (name, letter) => {
    expect(communityMarkLetter(name)).toBe(letter);
  });
});
