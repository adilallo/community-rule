import PDFDocument from "pdfkit";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { communityMark } from "../../../lib/create/communityMark";
import {
  buildRuleExportDocument,
  exportZineFilename,
  type RuleExportDocument,
} from "../../../lib/create/ruleExportModel";
import {
  ruleExportDocumentToZineBytes,
  zineSheetSides,
  type RuleZineOptions,
} from "../../../lib/create/ruleZinePdf";
import { readPdfFont } from "../../../lib/server/pdfFonts";

// jsdom's own byte types make pdfkit take a picture for a file name.
beforeAll(() => {
  vi.stubGlobal("ArrayBuffer", Buffer.alloc(0).buffer.constructor);
  vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer));
});
afterAll(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const notAgreed = { recorded: false, date: null, how: null, changed: false };

const baseRule: RuleExportDocument = {
  title: "Juniper Street Food Share",
  summary: "We share food with our neighbors.",
  mark: communityMark("Juniper Street Food Share"),
  agreement: notAgreed,
  sections: [
    {
      title: "Values",
      cards: [
        { title: "Care", lines: [{ body: "We look after each other." }] },
      ],
    },
  ],
  takeaway: "Has your Rule changed how your community works?",
  takeawayLink: "Tell an organizer what changed.",
  takeawayUrl: "https://communityrule.info/#ask-organizer",
  credit: "Written with CommunityRule. communityrule.info",
};

/** `x` and `y` in CSS pixels from the corner of the zine page. */
type Drawn = {
  text: string;
  size: number;
  x: number;
  y: number;
  right: number;
};

type Drawing = InstanceType<typeof PDFDocument> & {
  _ctm: number[];
  _fontSize: number;
};

/** What the file shows, by zine page and not by side of the paper. */
async function zineOf(
  rule: Partial<RuleExportDocument> = {},
  options: Partial<RuleZineOptions> = {},
) {
  const sides: { texts: (Drawn & { half: number })[]; rules: number[] }[] = [];
  const place = (doc: Drawing, x: number, y: number) => {
    const [a, , , d, e, f] = doc._ctm;
    const paperX = (a * x + e) / 0.75;
    return {
      half: paperX < 528 ? 0 : 1,
      x: paperX % 528,
      y: (doc.page.height - (d * y + f)) / 0.75,
    };
  };
  const { addPage, text, stroke, image, path } = PDFDocument.prototype;
  vi.spyOn(PDFDocument.prototype, "addPage").mockImplementation(function (
    this: Drawing,
    ...args
  ) {
    sides.push({ texts: [], rules: [] });
    return addPage.apply(this, args);
  });
  vi.spyOn(PDFDocument.prototype, "text").mockImplementation(function (
    this: Drawing,
    ...args: unknown[]
  ) {
    const [words, x, y] = args as [string, number, number];
    const at = place(this, x, y);
    sides.at(-1)?.texts.push({
      text: words,
      size: this._fontSize,
      ...at,
      right: at.x + this.widthOfString(words),
    });
    return text.apply(this, args as Parameters<typeof text>);
  } as typeof text);
  const strokes = vi
    .spyOn(PDFDocument.prototype, "stroke")
    .mockImplementation(function (this: Drawing, ...args) {
      return stroke.apply(this, args);
    });
  const images = vi
    .spyOn(PDFDocument.prototype, "image")
    .mockImplementation(function (this: Drawing, ...args) {
      return image.apply(this, args);
    });
  const paths = vi
    .spyOn(PDFDocument.prototype, "path")
    .mockImplementation(function (this: Drawing, ...args) {
      return path.apply(this, args);
    });
  const fills = vi.spyOn(PDFDocument.prototype, "fill");

  const bytes = await ruleExportDocumentToZineBytes(
    { ...baseRule, ...rule },
    readPdfFont,
    {
      color: [201, 254, 249],
      madeOn: new Date(2026, 11, 24, 12),
      ...options,
    },
  );
  const raw = Buffer.from(bytes).toString("latin1");
  const count = sides.length * 2;
  const pages: Drawn[][] = [];
  zineSheetSides(count).forEach((side, index) =>
    side.forEach((number, half) => {
      pages[number] = sides[index].texts.filter((at) => at.half === half);
    }),
  );
  return {
    raw,
    count,
    pages,
    sheetSides: sides.length,
    words: (page: number) => pages[page].map((at) => at.text).join(" "),
    /** Black lines are for writing the agreement, gray ones are for notes. */
    ruled: (color: string) =>
      strokes.mock.calls.filter(([ink]) => ink === color).length,
    images: images.mock.calls,
    shapes: paths.mock.calls.map(([shape]) => shape),
    fills: fills.mock.calls.map(([color]) => color),
  };
}

const NOTES = "Notes for our next meeting";
const sentence =
  "Anyone in the food share can propose a change at any gathering. ";

function expectInColumn(zine: Awaited<ReturnType<typeof zineOf>>): void {
  for (let page = 2; page < zine.count; page += 1) {
    const [left, right] = page % 2 === 0 ? [48, 472] : [56, 480];
    for (const at of zine.pages[page]) {
      expect(at.x).toBeGreaterThanOrEqual(left - 0.01);
      expect(at.right).toBeLessThanOrEqual(right + 0.01);
      expect(at.y).toBeGreaterThan(48);
      expect(at.y).toBeLessThan(780);
    }
  }
}

describe("the sides of the sheets", () => {
  it("puts the pages where the fold brings them in order", () => {
    expect(zineSheetSides(4)).toEqual([
      [4, 1],
      [2, 3],
    ]);
    expect(zineSheetSides(12)).toEqual([
      [12, 1],
      [2, 11],
      [10, 3],
      [4, 9],
      [8, 5],
      [6, 7],
    ]);
  });
});

describe("the zine of a finished Rule", () => {
  it("prints a Rule of one section on one sheet, in folding order", async () => {
    const zine = await zineOf();
    expect(zine.count).toBe(4);
    expect(zine.sheetSides).toBe(2);
    expect(zine.words(1)).toContain("Our Rule");
    expect(zine.words(2)).toContain("What is inside");
    expect(zine.words(3)).toContain("We look after each other.");
    expect(zine.words(4)).toContain(
      "This copy was made on 24 December 2026. Ask a member if",
    );
    expect(zine.ruled("#a4a4a4")).toBe(0);
    expectInColumn(zine);
  });

  it("asks the printer for both sides, the short edge and no scaling", async () => {
    const { raw } = await zineOf();
    expect(raw).toContain("/Duplex /DuplexFlipShortEdge");
    expect(raw).toContain("/PrintScaling /None");
    expect(raw).toContain("/DisplayDocTitle true");
    expect(raw.match(/\/MediaBox \[0 0 792 612\]/g)).toHaveLength(2);
    expect(raw).toContain("/URI (https://communityrule.info/#ask-organizer)");
  });

  it("keeps a Rule of forty pages in order", async () => {
    const zine = await zineOf({
      sections: Array.from({ length: 38 }, (_, index) => ({
        title: `Section ${index + 1}`,
        cards: [{ title: "Card", lines: [{ body: sentence.repeat(6) }] }],
      })),
    });
    // The list of 38 sections takes more than one page of its own.
    const first = zine.pages.findIndex(
      (page) => page?.[0].text === "Section 1",
    );
    expect(first).toBeGreaterThan(2);
    expect(zine.count).toBe(44);
    for (let index = 0; index < 38; index += 1) {
      expect(zine.pages[first + index][0].text).toBe(`Section ${index + 1}`);
    }
    for (let page = 2; page < zine.count; page += 1) {
      const number = zine.pages[page].find((at) => at.text === String(page));
      const footer = zine.pages[page].filter(
        (at) => at.y > 764 && at.text === String(page),
      );
      expect(number).toBeDefined();
      expect(footer).toHaveLength(1);
      expect(page % 2 === 0 ? footer[0].x : footer[0].right).toBeCloseTo(
        page % 2 === 0 ? 48 : 480,
        1,
      );
    }
    // The list names the page each section starts on.
    const row = zine.pages[2].findIndex((at) => at.text === "Section 5");
    expect(zine.pages[2][row - 1].text).toBe(String(first + 4));
    expectInColumn(zine);
  });

  it("starts each section on a page and leaves the spare pages for notes before the back", async () => {
    for (const [sections, count, notes] of [
      [2, 8, 3],
      [3, 8, 2],
      [4, 8, 1],
      [5, 8, 0],
    ]) {
      const zine = await zineOf({
        sections: Array.from({ length: sections }, (_, index) => ({
          title: `Section ${index}`,
          cards: [{ title: "Card", lines: [{ body: "Short." }] }],
        })),
      });
      expect(zine.count).toBe(count);
      expect(zine.ruled("#a4a4a4")).toBe(notes * 19);
      const titled = zine.pages.flatMap((page, number) =>
        page.some((at) => at.text === NOTES) ? [number] : [],
      );
      expect(titled).toEqual(notes > 0 ? [count - notes] : []);
      expect(zine.words(count)).toContain("CommunityRule");
    }
  });

  it("runs a paragraph longer than a page on, with two lines or more on each", async () => {
    for (const repeat of [51, 52, 53, 54, 120]) {
      const zine = await zineOf({
        sections: [
          {
            title: "Values",
            cards: [
              { title: "Care", lines: [{ body: sentence.repeat(repeat) }] },
            ],
          },
        ],
      });
      const lines = zine.pages.map(
        (page) =>
          page.filter((at) => sentence.repeat(3).includes(at.text.trim()))
            .length,
      );
      const used = lines.filter((count) => count > 0);
      expect(used.length).toBeGreaterThan(1);
      expect(Math.min(...used)).toBeGreaterThanOrEqual(2);
      const said = zine.pages
        .slice(3)
        .flatMap((page) =>
          page
            .filter((at) => sentence.repeat(3).includes(at.text.trim()))
            .map((at) => at.text),
        );
      expect(said.join(" ").replace(/\s+/g, " ").trim()).toBe(
        sentence.repeat(repeat).trim(),
      );
      expectInColumn(zine);
    }
  });

  it("keeps a name with two lines of the text under it", async () => {
    const pages = new Set<number>();
    for (let filler = 24; filler < 36; filler += 1) {
      const zine = await zineOf({
        sections: [
          {
            title: "Values",
            cards: [
              { title: "Care", lines: [{ body: "x\n".repeat(filler) }] },
              { title: "Trust", lines: [{ body: sentence.repeat(6) }] },
            ],
          },
        ],
      });
      const page = zine.pages.findIndex((texts) =>
        texts?.some((at) => at.text === "Trust"),
      );
      const name = zine.pages[page].findIndex((at) => at.text === "Trust");
      const under = zine.pages[page]
        .slice(name + 1)
        .filter((at) => sentence.repeat(3).includes(at.text.trim()));
      expect(under.length).toBeGreaterThanOrEqual(2);
      pages.add(page);
    }
    expect([...pages]).toEqual([3, 4]);
  });

  it("breaks a word or an address wider than the column", async () => {
    const address = `https://example.org/${"abcdefghij".repeat(20)}`;
    const word = "Donaudampfschifffahrtsgesellschaftskapitän".repeat(3);
    const zine = await zineOf({
      summary: word,
      sections: [
        {
          title: word,
          cards: [{ title: address, lines: [{ lead: word, body: address }] }],
        },
      ],
    });
    expectInColumn(zine);
    expect(zine.pages[3].map((at) => at.text).join("")).toContain(
      address.slice(20),
    );
  });

  it("steps a long name down and never lets it leave the cover's panel", async () => {
    const sizes: number[] = [];
    for (const title of [
      "Elm Street",
      "Juniper Street Neighborhood Food and Tool Share",
      "The Extraordinarily Neighborly Food and Tool Sharing Cooperative of Juniper Street",
      "Donaudampfschifffahrtsgesellschaftskapitänsmützenverein",
      "A very long name ".repeat(40).trim(),
    ]) {
      const [, cover] = (await zineOf({ title })).pages;
      sizes.push(cover[0].size);
      expect(cover.some((at) => at.text === "Our Rule")).toBe(true);
      for (const at of cover) {
        expect(at.x).toBeGreaterThanOrEqual(56 - 0.01);
        expect(at.right).toBeLessThanOrEqual(472 + 0.01);
        expect(at.y).toBeGreaterThan(56);
        expect(at.y).toBeLessThan(760);
      }
    }
    expect(sizes.slice(0, 4)).toEqual([52, 44, 36, 36]);
    expect(sizes[4]).toBeLessThan(36);
  });

  it("fits the longest name, summary and agreement on the covers", async () => {
    const zine = await zineOf(
      {
        title: "Wabash Workers Mutual Aid and Woodworking Guild.",
        summary: "We mow, mend and warm our whole neighborhood. "
          .repeat(5)
          .slice(0, 200)
          .trim(),
        agreement: {
          recorded: true,
          date: "Wednesday 24 September 2025, at our yearly gathering",
          how: sentence.repeat(8).trim(),
          changed: true,
        },
      },
      { madeOn: new Date(2026, 8, 30, 12) },
    );
    for (const [page, left, right, bottom] of [
      [1, 56, 472, 760],
      [2, 48, 472, 780],
      [zine.count, 48, 472, 780],
    ]) {
      const texts = zine.pages[page].filter(({ text }) => text !== "W");
      for (const [index, at] of texts.entries()) {
        expect(at.x).toBeGreaterThanOrEqual(left - 0.01);
        expect(at.right).toBeLessThanOrEqual(right + 0.01);
        expect(at.y).toBeGreaterThan(48);
        expect(at.y).toBeLessThan(bottom);
        for (const other of texts.slice(index + 1)) {
          const beside =
            other.x >= at.right - 0.01 || at.x >= other.right - 0.01;
          const apart = Math.abs(other.y - at.y);
          expect(beside || apart >= Math.min(at.size, other.size)).toBe(true);
        }
      }
    }
    expect(zine.words(2)).toContain("Changed since then.");
  });

  it("says on the back, in words that work on paper, how to tell an organizer", async () => {
    const zine = await zineOf();
    const lines = [...zine.pages[4]].sort((a, b) => a.y - b.y || a.x - b.x);
    const said = lines
      .map((at) => at.text)
      .join(" ")
      .replace(/\s+/g, " ");
    expect(said).toBe(
      "Has your Rule changed how your community works? Tell an organizer what changed. Go to communityrule.info and press Ask an organizer. This copy was made on 24 December 2026. Ask a member if the Rule has changed since. CommunityRule Written with CommunityRule. communityrule.info",
    );
    // One line cannot start until the one above it ends.
    const asked = lines.filter((at) => at.size === 18);
    const tops = [...new Set(asked.map((at) => at.y))];
    expect(tops).toHaveLength(3);
    expect(tops[1] - tops[0]).toBeCloseTo(24, 2);
    expect(tops[2] - tops[1]).toBeCloseTo(24, 2);
    const made = lines.find((at) => at.text.startsWith("This copy"))!;
    expect(made.y).toBeGreaterThan(tops[2] + 18);
    // Only what changed is a link: the address is there to be read.
    expect(zine.raw.match(/\/URI \(/g)).toHaveLength(1);
  });

  it("says Rule, as its file does, for a name no one can see", async () => {
    for (const title of ["", " \u00a0", "\u0007", "\u200b\u2060", "\u3164"]) {
      const { mark, ...named } = buildRuleExportDocument(
        { id: "rule-1", title, document: {} },
        "https://communityrule.info",
      );
      const zine = await zineOf({ title: named.title, mark });
      expect(zine.pages[1].map((at) => at.text)).toEqual([
        "Rule",
        "Our Rule",
        "R",
      ]);
      expect(zine.pages[2].at(-1)?.text).toBe("Rule");
      expect(exportZineFilename(title)).toBe("Rule zine.pdf");
      vi.restoreAllMocks();
    }
  });

  it("covers the zine in the Rule's color, with its picture or the mark", async () => {
    const color: [number, number, number] = [250, 220, 120];
    const mark = await zineOf({}, { color });
    expect(mark.fills).toContainEqual(color);
    expect(mark.shapes).toContain(baseRule.mark.shape);
    expect(mark.pages[1].at(-1)?.text).toBe("J");
    expect(mark.images).toHaveLength(0);
    vi.restoreAllMocks();

    const picture = new Uint8Array(
      await sharp({
        create: { width: 8, height: 8, channels: 3, background: "#8a7" },
      })
        .jpeg()
        .toBuffer(),
    );
    const zine = await zineOf({}, { color, picture });
    expect(zine.images).toHaveLength(1);
    expect(zine.images[0].slice(1)).toEqual([
      56,
      344,
      { width: 416, height: 416 },
    ]);
    expect(zine.shapes).not.toContain(baseRule.mark.shape);
    expect(zine.raw).toContain("/Subtype /Image");
  });

  it("has lines to write on only while no agreement is recorded", async () => {
    for (const agreement of [undefined, notAgreed]) {
      const zine = await zineOf({ agreement });
      expect(zine.words(2)).toContain("Not yet agreed");
      expect(zine.words(2)).toContain("When we agreed");
      expect(zine.ruled("#000000")).toBe(3);
      vi.restoreAllMocks();
    }
    const zine = await zineOf({
      agreement: {
        recorded: true,
        date: "14 June 2025",
        how: "By consensus at our June meeting.",
        changed: true,
      },
    });
    expect(zine.words(2)).toContain("Agreed 14 June 2025. Changed since then.");
    expect(zine.words(2)).toContain("By consensus at our June meeting.");
    expect(zine.words(2)).not.toContain("When we agreed");
    expect(zine.ruled("#000000")).toBe(0);
  });
});
