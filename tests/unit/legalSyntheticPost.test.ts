import { describe, expect, it } from "vitest";
import {
  buildLegalSyntheticPost,
  legalPathForSlug,
} from "../../lib/legalSyntheticPost";

describe("legalSyntheticPost", () => {
  it("maps slugs to public paths", () => {
    expect(legalPathForSlug("privacy")).toBe("/privacy");
    expect(legalPathForSlug("terms")).toBe("/terms");
    expect(legalPathForSlug("cookies")).toBe("/cookies");
    expect(legalPathForSlug("kit")).toBe("/kit");
  });

  it("builds a guide-shaped post from page messages", () => {
    const page = {
      banner: {
        title: "Privacy Policy",
        description: "How we handle information.",
        author: "Media Economies Design Lab",
      },
      updated: "Last updated {date}.",
      intro: ["Hello."],
      sections: [{ heading: "What we collect", paragraphs: ["Email."] }],
    };
    const post = buildLegalSyntheticPost("privacy", page, "2027-02-18");

    expect(post.slug).toBe("__legal__:privacy");
    expect(post.frontmatter.title).toBe("Privacy Policy");
    expect(post.filePath).toBe("messages/en/pages/privacy.json");
  });
});
