import { describe, expect, it } from "vitest";
import { extractUploadIdsFromUnknown } from "../../lib/server/uploads/extractUploadIds";

const ID = "550e8400-e29b-41d4-a716-446655440000";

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
