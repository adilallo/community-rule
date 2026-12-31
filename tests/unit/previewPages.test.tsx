import { readdirSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ComponentsPreview from "../../app/(dev)/components-preview/page.dev";

async function pageExtensions(environment: string) {
  vi.stubEnv("NODE_ENV", environment);
  vi.resetModules();
  return (await import("../../next.config.mjs")).default.pageExtensions;
}

afterEach(() => vi.unstubAllEnvs());

describe("development previews", () => {
  it("are pages while developing, and not in the production build", async () => {
    // Next finds instrumentation.ts by the same list.
    const usual = ["tsx", "ts", "jsx", "js"];
    expect(await pageExtensions("production")).toEqual(usual);
    expect(await pageExtensions("development")).toEqual([...usual, "dev.tsx"]);
  });

  it("all carry the name that keeps them out", () => {
    const pages = readdirSync("app/(dev)", { recursive: true })
      .map(String)
      .filter((file) => /(^|\/)page\./.test(file));
    expect(pages).toContain("components-preview/page.dev.tsx");
    for (const page of pages) expect(page).toMatch(/page\.dev\.tsx$/);
  });

  it("show the components", () => {
    render(<ComponentsPreview />);
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    expect(screen.getAllByRole("list").length).toBeGreaterThan(0);
  });
});
