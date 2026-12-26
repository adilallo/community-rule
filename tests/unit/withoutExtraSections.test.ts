import { describe, expect, it } from "vitest";
import { withoutExtraSections } from "../../lib/create/withoutExtraSections";

const section = (id: string) => [
  { kind: "text", id, blockTitle: "Who", placeholderText: "Everyone" },
];

describe("withoutExtraSections", () => {
  it("keeps the sections of values and of agreements of every kind", () => {
    const document = {
      sections: [],
      coreValues: [{ chipId: "ecology", label: "Ecology" }],
      methodSelections: {
        communication: [{ id: "shed-board" }],
        conflictManagement: [{ id: "tea-first" }],
      },
      customMethodCardFieldBlocksById: {
        ecology: section("a"),
        "shed-board": section("b"),
        "tea-first": section("c"),
      },
    };
    expect(withoutExtraSections(document)).toEqual(document);
  });

  it("drops the others from a copy and leaves what it was given alone", () => {
    const document = {
      coreValues: [{ chipId: "ecology", label: "Ecology" }],
      customMethodCardFieldBlocksById: {
        ecology: section("a"),
        "tools-first": section("b"),
      },
    };
    const before = structuredClone(document);
    expect(withoutExtraSections(document)).toEqual({
      coreValues: document.coreValues,
      customMethodCardFieldBlocksById: { ecology: section("a") },
    });
    expect(document).toEqual(before);
  });

  it("leaves the key out when no section is left", () => {
    expect(
      withoutExtraSections({
        sections: [],
        customMethodCardFieldBlocksById: { "tools-first": section("a") },
      }),
    ).toEqual({ sections: [] });
  });

  it.each([null, undefined, "text", [], {}, { sections: [] }])(
    "returns %j as it is",
    (document) => {
      expect(withoutExtraSections(document)).toBe(document);
    },
  );

  it.each([
    { customMethodCardFieldBlocksById: null },
    { customMethodCardFieldBlocksById: "text" },
    {
      coreValues: "text",
      methodSelections: null,
      customMethodCardFieldBlocksById: { a: section("a") },
    },
    {
      coreValues: [null, "text"],
      methodSelections: { communication: [null], membership: "text" },
      customMethodCardFieldBlocksById: { a: section("a") },
    },
  ])("reads a document of another shape, %j", (document) => {
    expect(withoutExtraSections(document)).not.toHaveProperty(
      "customMethodCardFieldBlocksById",
    );
  });
});
