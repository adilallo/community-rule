import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("the mark that a Rule's first invitation is not counted yet", () => {
  // A copy must start without it, and no page, API answer or export may send
  // it to a browser.
  it("is only named where the weekly totals are kept", () => {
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
          readFileSync(file, "utf8").includes("awaitsFirstInvite"),
        )
        .map((file) => path.relative(process.cwd(), file)),
    ).toEqual(["lib/server/weeklyCounts.ts"]);
  });
});
