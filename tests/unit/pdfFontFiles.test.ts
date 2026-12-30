import { globSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import sources from "../../public/fonts/pdf/sources.json";

const FOLDER = "public/fonts/pdf";
const files = globSync("*.woff", { cwd: FOLDER }).sort();
const read = (file: string) => readFileSync(`${FOLDER}/${file}`);

/** What a WOFF says about itself, by the numbers of the `name` table. */
function namesIn(file: string): Map<number, string> {
  const woff = read(file);
  const entry = Array.from(
    { length: woff.readUInt16BE(12) },
    (_, index) => 44 + index * 20,
  ).find((at) => woff.toString("latin1", at, at + 4) === "name")!;
  const start = woff.readUInt32BE(entry + 4);
  const packed = woff.subarray(start, start + woff.readUInt32BE(entry + 8));
  const table =
    packed.length < woff.readUInt32BE(entry + 12)
      ? inflateSync(packed)
      : packed;
  const texts = table.readUInt16BE(4);
  const names = new Map<number, string>();
  for (let at = 6; at < 6 + table.readUInt16BE(2) * 12; at += 12) {
    const from = texts + table.readUInt16BE(at + 10);
    const bytes = table.subarray(from, from + table.readUInt16BE(at + 8));
    names.set(
      table.readUInt16BE(at + 6),
      Buffer.from(bytes).swap16().toString("utf16le"),
    );
  }
  return names;
}

describe("the fonts in the PDF", () => {
  it("have their source on record, apart from two", () => {
    expect(files.length).toBeGreaterThan(30);
    expect([...Object.keys(sources), "CJK.woff", "Hangul.woff"].sort()).toEqual(
      files,
    );
  });

  it.each(files)("%s has its copyright line in the license file", (file) => {
    const license = file === "CJK.woff" ? "Apache-2.0.txt" : "OFL.txt";
    expect(read(license).toString("utf8").split("\n")).toContain(
      namesIn(file).get(0),
    );
  });

  // The license keeps "Nanum" for unchanged files, and these are cut down.
  it("carry no reserved name", () => {
    const LEGAL = [0, 7, 8, 9, 10, 11, 12, 13, 14];
    for (const file of files) {
      const names = [...namesIn(file)].filter(([id]) => !LEGAL.includes(id));
      expect(names.length, file).toBeGreaterThan(3);
      expect(names.map(([, name]) => name).join("\n"), file).not.toMatch(
        /nanum/i,
      );
    }
    expect(namesIn("Hangul.woff").get(1)).toBe("RuleHangul");
  });
});
