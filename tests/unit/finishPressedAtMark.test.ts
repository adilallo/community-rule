import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("the time of the press a guest's Rule was saved by", () => {
  // A copy must start without it, and no page, API answer or export may send
  // it to a browser.
  it("is only named where Finish sends, checks and stores it", () => {
    const files = ["app", "lib", "messages"].flatMap((folder) =>
      readdirSync(path.join(process.cwd(), folder), {
        recursive: true,
        withFileTypes: true,
      })
        .filter((entry) => entry.isFile() && /\.(tsx?|json)$/.test(entry.name))
        .map((entry) => path.join(entry.parentPath, entry.name)),
    );
    expect(files.length).toBeGreaterThan(500);
    expect(
      files
        .filter((file) =>
          readFileSync(file, "utf8").includes("finishPressedAt"),
        )
        .map((file) => path.relative(process.cwd(), file))
        .sort(),
    ).toEqual([
      "app/(app)/create/utils/guestFinishId.ts",
      "app/api/rules/route.ts",
      "lib/create/api.ts",
      "lib/server/validation/createFlowSchemas.ts",
    ]);
  });
});
