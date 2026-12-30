import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import sources from "../../app/fonts/sources.json";

const code = globSync("{app,lib,.storybook}/**/*.{ts,tsx,js,jsx,mjs,css}").map(
  (path) => ({ path, text: readFileSync(path, "utf8") }),
);

describe("the site's fonts", () => {
  it("come from the repository, so a build needs nothing from Google", () => {
    const asking = code.filter(({ text }) =>
      /next\/font\/google|fonts\.(googleapis|gstatic)\.com/.test(text),
    );
    expect(code.length).toBeGreaterThan(100);
    expect(asking.map(({ path }) => path)).toEqual([]);
  });

  // The build names a family after its constant, so two of one name would mix.
  it("each have a constant of their own", () => {
    const names = code.flatMap(({ text }) =>
      [...text.matchAll(/const (\w+) = localFont\(/g)].map(([, name]) =>
        name.toLowerCase(),
      ),
    );
    expect(names.length).toBeGreaterThan(20);
    expect(names).toEqual([...new Set(names)]);
  });

  // The other way round, the build packs a font into the styles of pages that
  // do not use it, and they fetch it.
  it("import their other ranges before the font itself", () => {
    const paired = globSync("app/fonts/*/*.ts")
      .map((path) => ({ path, text: readFileSync(path, "utf8") }))
      .filter(({ text }) => text.includes("next/font/local"));
    expect(paired.length).toBeGreaterThan(20);
    for (const { path, text } of paired) {
      expect(text.trimStart(), path).toMatch(
        /^import "\.\/\w+\.css";\nimport localFont from "next\/font\/local";/,
      );
    }
  });

  it("have their source on record and a license next to them", () => {
    const files = globSync("*/*.woff2", { cwd: "app/fonts" }).sort();
    expect(Object.keys(sources).sort()).toEqual(files);
    for (const file of files) {
      expect(
        existsSync(join("app/fonts", dirname(file), "LICENSE.txt")),
        file,
      ).toBe(true);
    }
  });
});
