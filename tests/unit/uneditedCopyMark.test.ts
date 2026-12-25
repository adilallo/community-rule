import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("the mark on a copy its owner has not edited", () => {
  // Every other write to a Rule must leave the mark alone, and no page, API
  // answer or export may send it to a browser.
  it("is only named where it is set, cleared or filtered on", () => {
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
        .filter((file) => readFileSync(file, "utf8").includes("uneditedCopy"))
        .map((file) => path.relative(process.cwd(), file))
        .sort(),
    ).toEqual([
      "app/api/rules/[id]/duplicate/route.ts",
      "app/api/rules/[id]/make-copy/route.ts",
      "app/api/rules/[id]/route.ts",
      "app/api/use-cases/[slug]/duplicate/route.ts",
      "lib/server/ruleFollowUp.ts",
      "lib/server/ruleLaunchCounts.ts",
    ]);
  });
});
