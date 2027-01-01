import { describe, expect, it } from "vitest";
import { browserFiles } from "../utils/sourceFiles";

const CARD_LIBRARY = [
  "messages/en/create/customRule/communication.json",
  "messages/en/create/customRule/membership.json",
  "messages/en/create/customRule/decisionApproaches.json",
  "messages/en/create/customRule/conflictManagement.json",
];

const HOME = ["app/(marketing)/layout.tsx", "app/(marketing)/page.tsx"];
const TEMPLATES = [
  "app/(marketing)/layout.tsx",
  "app/(marketing)/templates/page.tsx",
];
const CASE_STUDY_RULE = [
  "app/(marketing-case-study)/layout.tsx",
  "app/(marketing-case-study)/use-cases/[slug]/rule/page.tsx",
];

describe("the files a browser gets", () => {
  it("are found behind a page that the server draws", () => {
    expect(browserFiles(["app/(app)/create/layout.tsx"])).toEqual(
      expect.arrayContaining(CARD_LIBRARY),
    );
  });

  it.each([
    ["Home", HOME],
    ["the list of templates", TEMPLATES],
    ["a case study's Rule", CASE_STUDY_RULE],
  ])("hold no texts of the card library on %s", (_page, entries) => {
    const files = browserFiles(entries);
    expect(files).toContain("app/components/buttons/Button/Button.tsx");
    expect(files.filter((file) => CARD_LIBRARY.includes(file))).toEqual([]);
  });
});
