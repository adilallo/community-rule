import { describe, expect, it } from "vitest";
import {
  extractUploadIdsFromUnknown,
  rewriteUploadIdsInUnknown,
} from "../../lib/server/uploads/extractUploadIds";

const ID = "550e8400-e29b-41d4-a716-446655440000";
const NEXT = "550e8400-e29b-41d4-a716-446655440001";

describe("extractUploadIdsFromUnknown", () => {
  it("collects unique upload ids from nested JSON", () => {
    expect(
      extractUploadIdsFromUnknown({
        logo: `/api/uploads/${ID}`,
        nested: { also: `/api/uploads/${ID}` },
        other: "/api/uploads/not-a-uuid",
      }),
    ).toEqual([ID]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(extractUploadIdsFromUnknown({ text: "no files" })).toEqual([]);
  });
});

describe("rewriteUploadIdsInUnknown", () => {
  it("rewrites matching paths and leaves others", () => {
    expect(
      rewriteUploadIdsInUnknown(
        {
          logo: `/api/uploads/${ID}`,
          nested: { also: `/api/uploads/${ID}` },
          other: `/api/uploads/${NEXT}`,
        },
        new Map([[ID, "6ba7b810-9dad-41d1-80b4-00c04fd430c8"]]),
      ),
    ).toEqual({
      logo: "/api/uploads/6ba7b810-9dad-41d1-80b4-00c04fd430c8",
      nested: { also: "/api/uploads/6ba7b810-9dad-41d1-80b4-00c04fd430c8" },
      other: `/api/uploads/${NEXT}`,
    });
  });

  it("returns the original value when there is nothing to replace", () => {
    const value = { text: "no files" };
    expect(rewriteUploadIdsInUnknown(value, new Map())).toBe(value);
  });
});
