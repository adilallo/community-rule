import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { governanceBookletPath } from "../../../lib/assetUtils";

const publicRoot = join(process.cwd(), "public");

describe("the Community Rules booklet", () => {
  it("is a PDF", () => {
    const bytes = readFileSync(join(publicRoot, governanceBookletPath()));
    expect(bytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
