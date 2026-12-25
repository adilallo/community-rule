import { afterEach, describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import ContentContainer from "../../app/components/content/ContentContainer";
import type { BlogPost } from "../../lib/content";

const post: BlogPost = {
  slug: "making-decisions-without-hierarchy",
  frontmatter: {
    title: "Making Decisions Without Hierarchy",
    description: "Description",
    author: "Author",
    date: "2025-08-01",
  },
  content: "",
  htmlContent: "",
  filePath: "making-decisions-without-hierarchy.md",
  lastModified: new Date("2025-08-01"),
};

describe("ContentContainer date", () => {
  const original = process.env.TZ;

  afterEach(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });

  it.each(["America/Denver", "UTC", "Pacific/Kiritimati"])(
    "prints the month in the content file for a reader in %s",
    (zone) => {
      process.env.TZ = zone;
      expect(renderToString(<ContentContainer post={post} />)).toContain(
        "August 2025",
      );
    },
  );

  it.each(["America/Denver", "UTC", "Pacific/Kiritimati"])(
    "prints a story's day for a reader in %s",
    (zone) => {
      process.env.TZ = zone;
      expect(
        renderToString(<ContentContainer post={post} size="useCase" />),
      ).toContain("1 August 2025");
    },
  );
});
