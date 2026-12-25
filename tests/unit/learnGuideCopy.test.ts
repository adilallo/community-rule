import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const BLOG_DIR = path.join(process.cwd(), "content/blog");

function readGuide(slug: string): string {
  return readFileSync(path.join(BLOG_DIR, `${slug}.md`), "utf8");
}

function bodyAfterFrontmatter(markdown: string): string {
  return markdown.replace(/^---[\s\S]*?---\n*/, "").trim();
}

function lastParagraph(markdown: string): string {
  const body = bodyAfterFrontmatter(markdown);
  const paragraphs = body.split(/\n\n+/).map((paragraph) => paragraph.trim());
  return paragraphs[paragraphs.length - 1] ?? "";
}

describe("Learn guide copy", () => {
  it("opens Digital Mediation on the setup and ends on its closing line", () => {
    const body = bodyAfterFrontmatter(
      readGuide("digital-mediation-and-the-death-of-nuance"),
    );
    const setup = "Your organizing group lives in a Discord server.";
    const thesis = "This isn't neutral.";
    const closing =
      "The anti-social network isn't about rejecting technology. It's about refusing to let corporate platforms mediate all human connection and political organizing. It's about building tools that serve us rather than extract from us. It's about remembering that the most important networks are the ones between actual people, in actual space, building actual power together.";

    expect(body.startsWith(setup)).toBe(true);
    expect(body.indexOf(thesis)).toBeGreaterThan(body.indexOf(setup));
    expect(lastParagraph(body)).toBe(closing);
  });
});
