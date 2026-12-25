import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const read = (file: string) => readFileSync(resolve(root, file), "utf8");

/**
 * Files that still have times of their own. Take a file off when it uses
 * `lib/motion` and the `motion-*` classes. Never add one.
 */
const NOT_YET_SWITCHED = [
  "app/(app)/create/screens/review/CommunityCard.tsx",
  "app/(app)/create/screens/select/CommunityStructureSelectScreen.tsx",
  "app/components/asset/Logo/Logo.tsx",
  "app/components/controls/Chip/Chip.view.tsx",
];

const OWN_MOTION = [
  /\btransition-(all|colors|opacity|shadow|transform|\[)/,
  /\b(duration|delay)-(\d|\[|\()/,
  /\bease-(in|out|linear|initial|\[|\()/,
  /\banimate-(?!pulse\b|spin\b)/,
  /\b(active|hover|focus|focus-visible):scale-/,
  /\bbehavior:\s*["']smooth["']|\bscroll-smooth\b/,
  /\b(transition|animation)(Duration|Delay|TimingFunction)?:\s*["'`]/,
  /\bcubic-bezier\(/,
];

const ownMotion = (file: string) =>
  read(file)
    .split("\n")
    .filter((line) => OWN_MOTION.some((pattern) => pattern.test(line)))
    .map((line) => `${file}: ${line.trim()}`);

describe("one set of times for all motion", () => {
  it("is used by every component", () => {
    const files = readdirSync(resolve(root, "app"), {
      recursive: true,
      encoding: "utf8",
    })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => `app/${file}`);
    expect(files.length).toBeGreaterThan(300);
    expect(
      files
        .filter((file) => !NOT_YET_SWITCHED.includes(file))
        .flatMap(ownMotion),
    ).toEqual([]);
  });

  it.each(NOT_YET_SWITCHED)("still has to be used by %s", (file) => {
    expect(ownMotion(file), "Take this file off the list").not.toEqual([]);
  });

  it("is written down once in the CSS", () => {
    const others = read("app/tailwind.css")
      .replace(/^\s*--(motion|ease)-[a-z]+:.*$/gm, "")
      // Keeps the browser from ever painting a filled-in field yellow.
      .replace("transition: background-color 99999s ease-out;", "")
      .match(
        /(?<![\w.])(?!0s)\d*\.?\d+m?s\b|cubic-bezier\(|(?<!-)\bease(-in|-out|-in-out)?\b/g,
      );
    expect(others).toBeNull();
  });
});
