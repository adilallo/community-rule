import { describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: vi.fn(),
    },
  },
}));

import { isShareSlug } from "../../lib/sharePaths";
import { generateShareSlug } from "../../lib/server/shareSlug";

describe("generateShareSlug", () => {
  it("returns the rotating slug shape", () => {
    for (let i = 0; i < 12; i += 1) {
      expect(isShareSlug(generateShareSlug())).toBe(true);
    }
  });
});
