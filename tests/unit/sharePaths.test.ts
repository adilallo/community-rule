import { describe, expect, it } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import {
  ASK_ORGANIZER_HASH,
  askOrganizerUrl,
  buildShareRuleUrl,
  formatShareUrlDisplay,
  isShareSlug,
  ruleExportMarkdownUrl,
  ruleExportPdfUrl,
  shareCopyUrl,
  shareRulePath,
} from "../../lib/sharePaths";

describe("sharePaths", () => {
  it("accepts the rotating slug shape", () => {
    expect(isShareSlug("k7f2-9qxm")).toBe(true);
    expect(isShareSlug("K7F2-9QXM")).toBe(false);
    expect(isShareSlug("not-a-slug")).toBe(false);
  });

  it("builds /r/{slug} URLs and the display host+path", () => {
    expect(shareRulePath("k7f2-9qxm")).toBe("/r/k7f2-9qxm");
    expect(buildShareRuleUrl("https://communityrule.info", "k7f2-9qxm")).toBe(
      "https://communityrule.info/r/k7f2-9qxm",
    );
    expect(
      formatShareUrlDisplay("https://communityrule.info", "k7f2-9qxm"),
    ).toBe("communityrule.info/r/k7f2-9qxm");
  });

  it("copies the slug URL once a link is on, otherwise the internal Rule URL", () => {
    expect(
      shareCopyUrl({
        origin: "https://communityrule.info",
        ruleId: "rule-1",
        shareSlug: "k7f2-9qxm",
        visibility: RULE_VISIBILITY.shared_by_link,
      }),
    ).toBe("https://communityrule.info/r/k7f2-9qxm");
    expect(
      shareCopyUrl({
        origin: "https://communityrule.info",
        ruleId: "rule-1",
        shareSlug: null,
        visibility: RULE_VISIBILITY.private,
      }),
    ).toBe("https://communityrule.info/rules/rule-1");
  });

  it("builds Ask an organizer and export URLs", () => {
    expect(ASK_ORGANIZER_HASH).toBe("ask-organizer");
    expect(askOrganizerUrl("https://communityrule.info/")).toBe(
      "https://communityrule.info/#ask-organizer",
    );
    expect(
      ruleExportPdfUrl("https://communityrule.info", "rule/1", "tok"),
    ).toBe("https://communityrule.info/api/rules/rule%2F1/export/pdf?t=tok");
    expect(
      ruleExportMarkdownUrl("https://communityrule.info", "id", "tok"),
    ).toBe("https://communityrule.info/api/rules/id/export/md?t=tok");
  });
});
