import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A `loading.tsx` above a page makes Next send 200 and the page shell before
 * the page can call `notFound()`, and hides the page's words from anyone whose
 * scripts do not run.
 */
describe("marketing routes", () => {
  it("have no loading file, so a missing page can answer 404", () => {
    const files = readdirSync("app/(marketing)", {
      recursive: true,
      encoding: "utf8",
    });
    expect(files.filter((file) => /^loading\./.test(basename(file)))).toEqual(
      [],
    );
  });
});
