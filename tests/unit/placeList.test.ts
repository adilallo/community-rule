import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readPlaceList, type PlaceListFiles } from "../../lib/server/placeList";
import { unzipOne } from "../../lib/server/unzipOne";

/** Small pieces, so that lines and letters fall across two of them. */
async function* file(rows: string[][]) {
  const bytes = Buffer.from(
    ["# a comment", ...rows.map((cells) => cells.join("\t"))].join("\n"),
  );
  for (let at = 0; at < bytes.length; at += 7) yield bytes.subarray(at, at + 7);
}

const country = (code: string, name: string, id: number) => {
  const cells = Array<string>(19).fill("");
  cells[0] = code;
  cells[4] = name;
  cells[7] = "1000000";
  cells[16] = String(id);
  return cells;
};
const place = (
  id: number,
  name: string,
  [countryCode, state = "", county = ""]: string[],
  population: number,
  kind = "PPL",
) => {
  const cells = Array<string>(19).fill("");
  cells[0] = String(id);
  cells[1] = name;
  cells[7] = kind;
  cells[8] = countryCode;
  cells[10] = state;
  cells[11] = county;
  cells[14] = String(population);
  return cells;
};

function files(
  places: string[][],
  changes: Partial<PlaceListFiles> = {},
): PlaceListFiles {
  return {
    countries: file([
      country("US", "United States", 1),
      country("GB", "United Kingdom", 2),
      country("SG", "Singapore", 3),
    ]),
    states: file([
      ["US.CO", "Colorado", "Colorado", "11"],
      ["US.OR", "Oregon", "Oregon", "12"],
      ["GB.ENG", "England", "England", "13"],
    ]),
    counties: file([
      ["US.CO.001", "Alder County", "Alder County", "101"],
      ["US.CO.002", "Birch County", "Birch County", "102"],
      ["GB.ENG.A1", "Fernhill", "Fernhill", "103"],
    ]),
    places: file(places),
    ...changes,
  };
}

const labels = async (places: string[][]) =>
  new Map(
    (await readPlaceList(files(places))).map((row) => [row.id, row.label]),
  );

describe("readPlaceList", () => {
  it("reads a town with its county, state and country", async () => {
    const rows = await readPlaceList(
      files([place(1001, "Fernhöhe", ["US", "CO", "001"], 1200)]),
    );
    expect(rows.find((row) => row.id === 1001)).toEqual({
      id: 1001,
      label: "Fernhöhe, Colorado",
      name: "Fernhöhe",
      county: "Alder County",
      state: "Colorado",
      country: "United States",
      population: 1200,
      search: "fernhohe",
    });
  });

  it("offers counties, states and countries too, as large as their towns", async () => {
    const rows = await readPlaceList(
      files([
        place(1001, "Fernhill", ["US", "CO", "001"], 1200),
        place(1002, "Alder Park", ["US", "CO", "001"], 300),
        place(1003, "Fernhill Old Town", ["US", "CO", "001"], 500, "PPLX"),
      ]),
    );
    const find = (id: number) => rows.find((row) => row.id === id);
    expect(find(101)).toMatchObject({
      label: "Alder County, Colorado",
      county: "Alder County",
      population: 1500,
    });
    expect(find(11)).toMatchObject({
      label: "Colorado, United States",
      county: null,
      state: "Colorado",
      population: 1500,
    });
    expect(find(1)).toMatchObject({
      label: "United States",
      county: null,
      state: null,
      country: "United States",
    });
  });

  it("puts single spaces between the words of a name", async () => {
    const all = await readPlaceList(
      files([place(1001, "North  Fernhill ", ["SG"], 900)]),
    );
    expect(all.map((each) => each.label)).toContain(
      "North Fernhill, Singapore",
    );
  });

  it("keeps a place with no recorded number of people", async () => {
    expect((await labels([place(1001, "Fernhill", ["GB"], 0)])).get(1001)).toBe(
      "Fernhill, United Kingdom",
    );
  });

  it("leaves out places where nobody lives any more", async () => {
    const rows = await labels([
      place(1001, "Fernhill", ["US", "CO"], 0, "PPLH"),
      place(1002, "Alderton", ["US", "CO"], 0, "PPLQ"),
    ]);
    expect(rows.has(1001)).toBe(false);
    expect(rows.has(1002)).toBe(false);
  });

  it("adds the county when a state has two towns of one name", async () => {
    const rows = await labels([
      place(1001, "Fernhill", ["US", "CO", "001"], 1200),
      place(1002, "Fernhill", ["US", "CO", "002"], 80),
      place(1003, "Fernhill", ["US", "OR"], 900),
    ]);
    expect(rows.get(1001)).toBe("Fernhill, Alder County, Colorado");
    expect(rows.get(1002)).toBe("Fernhill, Birch County, Colorado");
    expect(rows.get(1003)).toBe("Fernhill, Oregon");
  });

  it("says that a county is one when a town already has its words", async () => {
    const rows = await labels([place(1001, "Fernhill", ["GB", "ENG"], 1200)]);
    expect(rows.get(1001)).toBe("Fernhill, United Kingdom");
    expect(rows.get(103)).toBe("Fernhill, England, United Kingdom");
  });

  it("keeps only the largest of places that nothing tells apart", async () => {
    const rows = await labels([
      place(1001, "Fernhill", ["US", "CO", "001"], 80),
      place(1002, "Fernhill", ["US", "CO", "001"], 1200),
      place(1003, "Singapore", ["SG"], 5000),
    ]);
    expect(rows.has(1001)).toBe(false);
    expect(rows.get(1002)).toBe("Fernhill, Alder County, Colorado");
    expect(rows.get(3)).toBe("Singapore");
    expect(rows.has(1003)).toBe(false);
    expect(new Set(rows.values()).size).toBe(rows.size);
  });

  it("refuses a file in another form, or an empty one", async () => {
    await expect(
      readPlaceList(files([], { places: file([["<html>"]]) })),
    ).rejects.toThrow("cities500.txt is not in the expected form (row 1).");
    await expect(
      readPlaceList(files([], { counties: file([]) })),
    ).rejects.toThrow("admin2Codes.txt is empty.");
    await expect(
      readPlaceList(files([place(NaN, "Fernhill", ["US"], 1)])),
    ).rejects.toThrow("A place has no usable number.");
  });
});

function zipped(name: string, content: string, extraLocal = 0): Buffer {
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30 + name.length + extraLocal);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(name.length, 26);
  local.writeUInt16LE(extraLocal, 28);
  local.write(name, 30);
  const entry = Buffer.alloc(46 + name.length);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt32LE(data.length, 20);
  entry.writeUInt32LE(Buffer.byteLength(content), 24);
  entry.writeUInt16LE(name.length, 28);
  entry.write(name, 46);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt32LE(local.length + data.length, 16);
  return Buffer.concat([local, data, entry, end]);
}

describe("unzipOne", () => {
  const read = async (zip: Buffer, name = "a.txt") => {
    const chunks: Uint8Array[] = [];
    for await (const chunk of unzipOne(zip, name)) chunks.push(chunk);
    return Buffer.concat(chunks).toString();
  };

  it("reads the named file", async () => {
    const text = "Fernhill\n".repeat(20_000);
    expect(await read(zipped("a.txt", text, 9))).toBe(text);
  });

  it("refuses a zip that is cut off, damaged or without the file", async () => {
    const zip = zipped("a.txt", "Fernhill".repeat(50));
    await expect(read(zip.subarray(0, zip.length - 30))).rejects.toThrow();
    await expect(read(zip, "b.txt")).rejects.toThrow("no readable b.txt");
    const damaged = Buffer.from(zip);
    damaged.fill(0xff, 36, 44);
    await expect(read(damaged)).rejects.toThrow();
  });
});
