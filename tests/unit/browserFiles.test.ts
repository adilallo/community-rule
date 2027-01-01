import { describe, expect, it } from "vitest";
import { browserFiles, routeFiles } from "../utils/sourceFiles";

const CARD_LIBRARY = [
  "messages/en/create/customRule/communication.json",
  "messages/en/create/customRule/membership.json",
  "messages/en/create/customRule/decisionApproaches.json",
  "messages/en/create/customRule/conflictManagement.json",
];

const CREATE_FLOW_FILES =
  /^messages\/en\/create\/|^lib\/create\/api\.ts$|\/anonymousDraftStorage\.ts$/;

const PUBLIC_PAGES = ["app/(marketing)", "app/(marketing-case-study)"].flatMap(
  (group) =>
    routeFiles(group)
      .filter((file) => file.endsWith("/page.tsx"))
      .map((file) => [file, ["app/layout.tsx", `${group}/layout.tsx`, file]]),
) as [string, string[]][];

describe("the files a browser gets", () => {
  it("are found behind a page that the server draws", () => {
    expect(browserFiles(["app/(app)/create/layout.tsx"])).toEqual(
      expect.arrayContaining(CARD_LIBRARY),
    );
  });

  it("hold the Log in form on every public page", () => {
    expect(PUBLIC_PAGES.length).toBeGreaterThan(25);
    for (const [page, files] of PUBLIC_PAGES) {
      expect(browserFiles(files), page).toContain(
        "app/components/modals/Login/LoginForm.tsx",
      );
    }
  });

  it.each(PUBLIC_PAGES)(
    "hold nothing of the create flow's texts or drafts on %s",
    (_page, files) => {
      expect(
        browserFiles(files).filter((file) => CREATE_FLOW_FILES.test(file)),
      ).toEqual([]);
    },
  );
});
