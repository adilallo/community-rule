import { describe, expect, test, vi } from "vitest";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect,
}));

import BlogPage from "../../app/(marketing)/blog/page";

describe("Blog index", () => {
  test("sends /blog to Learn", () => {
    expect(() => BlogPage()).toThrow("NEXT_REDIRECT:/learn");
    expect(redirect).toHaveBeenCalledWith("/learn");
  });
});
