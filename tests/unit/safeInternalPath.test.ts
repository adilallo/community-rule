import { describe, expect, it } from "vitest";
import { safeInternalPath } from "../../lib/safeInternalPath";

describe("safeInternalPath", () => {
  it.each([
    "/profile",
    "/create/review?syncDraft=1",
    "/invite/rule-1?copy=1#top",
  ])("keeps a path on this site (%s)", (path) => {
    expect(safeInternalPath(path)).toBe(path);
  });

  it.each([
    null,
    undefined,
    "",
    "profile",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r\\evil.example",
  ])("sends anything that could leave the site to Home (%j)", (path) => {
    expect(safeInternalPath(path)).toBe("/");
  });
});
