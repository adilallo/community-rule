import { inflateSync } from "node:zlib";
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
import { ruleExportDocumentToPdfBytes } from "../../../lib/create/ruleExportPdf";
import { communityMark } from "../../../lib/create/communityMark";
import type { RuleExportDocument } from "../../../lib/create/ruleExportModel";
import {
  createPdfTypesetter,
  type PdfSpan,
} from "../../../lib/create/ruleExportPdfText";
import { readPdfFont } from "../../../lib/server/pdfFonts";

// jsdom puts its own byte types in place of Node's, and pdfkit then takes the
// compressed parts of the file for text and a logo for a file name.
beforeAll(() => {
  vi.stubGlobal("ArrayBuffer", Buffer.alloc(0).buffer.constructor);
  vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer));
});
afterAll(() => {
  vi.unstubAllGlobals();
});

const baseRule: RuleExportDocument = {
  title: "Elm Street Garden",
  summary: "We grow food together.",
  mark: communityMark("Elm Street Garden"),
  agreement: { recorded: false, date: null, how: null, changed: false },
  sections: [
    {
      title: "Values",
      cards: [
        {
          title: "Care",
          lines: [
            { body: "We look after each other." },
            { lead: "Signals of violation", body: "Nobody checks in." },
          ],
        },
      ],
    },
  ],
  takeaway: "Has your Rule changed how your community works?",
  takeawayLink: "Tell an organizer what changed.",
  takeawayUrl: "https://communityrule.info/#ask-organizer",
  credit: "Written with CommunityRule. communityrule.info",
};

async function pdfOf(
  rule: Partial<RuleExportDocument> = {},
  logo?: Uint8Array,
) {
  const loaded: string[] = [];
  const bytes = await ruleExportDocumentToPdfBytes(
    { ...baseRule, ...rule },
    (file) => {
      loaded.push(file);
      return readPdfFont(file);
    },
    logo,
  );
  const raw = Buffer.from(bytes).toString("latin1");
  const pages = [...raw.matchAll(/\/Type \/Page\b(?!s)/g)].length;
  return { raw, pages, loaded };
}

const unescaped = (text: string): string => text.replace(/\\([()\\])/g, "$1");

/** The name a PDF reader shows, which the file keeps in an object of its own. */
function documentTitle(raw: string): string | undefined {
  const id = raw.match(/\/Title (\d+) 0 R/)?.[1];
  const title = raw.match(
    new RegExp(`\\n${id} 0 obj\\n\\(([\\s\\S]*?)\\)\\nendobj`),
  )?.[1];
  return title && unescaped(title);
}

/** A PDF text string with letters outside Latin is UTF-16 after a mark. */
function utf16(text: string): string {
  return Buffer.from(`\ufeff${text}`, "utf16le").swap16().toString("latin1");
}

function pageContents(raw: string): string {
  return [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)]
    .map(([, stream]) => {
      try {
        return inflateSync(Buffer.from(stream, "latin1")).toString("latin1");
      } catch {
        return "";
      }
    })
    .join("\n");
}

const tagCount = (raw: string, tag: string): number =>
  [...raw.matchAll(new RegExp(`/S /${tag}\\b`, "g"))].length;

async function typesetter(spans: PdfSpan[]) {
  const doc = new PDFDocument({ autoFirstPage: true, margin: 0 });
  const type = createPdfTypesetter(doc, readPdfFont);
  await type.prepare(spans);
  return type;
}

async function linesOf(
  text: string,
  width = 480,
  style: PdfSpan["style"] = "regular",
) {
  const spans: PdfSpan[] = [{ text, style }];
  return (await typesetter(spans)).layout(spans, 10, width);
}

describe("the PDF of a finished Rule", () => {
  it("carries the Rule's name, its language and tagged headings", async () => {
    const { raw, pages } = await pdfOf();
    expect(documentTitle(raw)).toBe("Elm Street Garden");
    expect(raw).toContain("/DisplayDocTitle true");
    expect(raw).toContain("/Lang (en)");
    expect(raw).toContain("/Marked true");
    expect(tagCount(raw, "H1")).toBe(1);
    expect(tagCount(raw, "H2")).toBe(1);
    expect(tagCount(raw, "H3")).toBe(1);
    expect(tagCount(raw, "Link")).toBe(1);
    expect(raw).toContain("/URI (https://communityrule.info/#ask-organizer)");
    expect(pages).toBe(1);
  });

  it("keeps the credit and page number out of the text on every page", async () => {
    const body = "Anyone may ask a question before the group decides. ".repeat(
      20,
    );
    const { raw, pages } = await pdfOf({
      sections: [
        {
          title: "Decision-making",
          cards: Array.from({ length: 12 }, (_, index) => ({
            title: `Card ${index}`,
            lines: [{ body }],
          })),
        },
      ],
    });
    expect(pages).toBeGreaterThan(1);
    const footers = pageContents(raw).match(
      /\/Artifact <<\s*\/Type \/Pagination/g,
    );
    expect(footers).toHaveLength(pages);
  });

  it("names a Rule in its own script and embeds a font that has it", async () => {
    const title = "مجتمع الحديقة";
    const { raw, loaded } = await pdfOf({ title });
    expect(documentTitle(raw)).toBe(utf16(title));
    expect(raw).toMatch(/\/FontName \/[A-Z]{6}\+NotoSansArabic/);
    expect(loaded).toContain("Arabic");
    // The letters a reader copies or hears are the writer's, in their order.
    const spoken = `/ActualText (${utf16(title)})`;
    expect(unescaped(pageContents(raw)).includes(spoken)).toBe(true);
  });

  it("loads only the fonts an English Rule needs", async () => {
    const { loaded } = await pdfOf();
    expect(loaded.sort()).toEqual([
      "Bricolage-700",
      "Inter-400",
      "Inter-500",
      "Inter-700",
    ]);
  });
});

describe("the picture beside the Rule's name", () => {
  const WHITE = "1 1 1 scn";
  const contents = async (name: string) =>
    pageContents((await pdfOf({ mark: communityMark(name) })).raw);

  it("is the community's mark in black, its letter in white", async () => {
    const drawn = await contents("Elm Street Garden");
    expect(drawn).toContain("0 0 0 scn");
    expect(drawn).toContain(WHITE);
  });

  it("stays whole for a letter no font has, or none at all", async () => {
    expect(await contents("\u{16a0} runes")).not.toContain(WHITE);
    expect(await contents("🌱")).not.toContain(WHITE);
  });

  it("is the logo when there is one, and no mark", async () => {
    const logo = await sharp({
      create: { width: 288, height: 288, channels: 3, background: "#c00" },
    })
      .jpeg()
      .toBuffer();
    const { raw } = await pdfOf({}, logo);
    expect(raw).toContain("/DCTDecode");
    expect(pageContents(raw)).not.toContain(WHITE);
    const ring = "1.5 w";
    expect(pageContents(raw)).toContain(ring);
    expect(await contents("Elm Street Garden")).not.toContain(ring);
  });
});

describe("the space around the PDF's lines", () => {
  const PAGE_HEIGHT = 792;
  const HEADING_SIZE = 18;
  const MARK_FOOT = ((12.7 + 19) * 72) / 25.4;
  const sentence = "A food share that runs every Sunday on Juniper Street. ";

  async function drawnOn(rule: Partial<RuleExportDocument>) {
    const drawn = pageContents((await pdfOf(rule)).raw);
    return {
      lines: [
        ...drawn.matchAll(/^[\d.]+ ([\d.]+) m\n([\d.]+) \1 l\nS/gm),
      ]
        // The closing link's underline stops well short of the right margin.
        .filter(([, , right]) => Number(right) > 500)
        .map(([, y]) => Number(y)),
      headings: [
        ...drawn.matchAll(
          /1 0 0 1 [\d.]+ ([\d.]+) Tm\n\/F\d+ ([\d.]+) Tf/g,
        ),
      ]
        .filter(([, , size]) => Number(size) === HEADING_SIZE)
        .map(([, y]) => PAGE_HEIGHT - Number(y)),
      texts: [...drawn.matchAll(/1 0 0 1 [\d.]+ ([\d.]+) Tm/g)].map(
        ([, y]) => PAGE_HEIGHT - Number(y),
      ),
    };
  }

  it.each([0, 1, 2, 4])(
    "keeps the mark and every line clear of the words, %i sentences long",
    async (sentences) => {
      const { lines, headings, texts } = await drawnOn({
        summary: sentence.repeat(sentences).trim(),
      });
      expect(headings).toHaveLength(1);
      expect(lines).toHaveLength(1);
      const headerFoot = Math.max(
        MARK_FOOT,
        ...texts.filter((y) => y < lines[0]),
      );
      expect(lines[0] - headerFoot).toBeGreaterThanOrEqual(24);
      headings.forEach((baseline, index) => {
        expect(
          baseline - HEADING_SIZE - lines[index],
        ).toBeGreaterThanOrEqual(12 * 0.75);
      });
    },
  );
});

describe("the PDF's page breaks", () => {
  type Drawn = { page: number; text: string; x: number; y: number };

  /** Every line drawn, in the order it is read, without the page footers. */
  async function drawnLines(rule: Partial<RuleExportDocument>) {
    const drawn: Drawn[] = [];
    let page = 0;
    const addPage = PDFDocument.prototype.addPage;
    const text = PDFDocument.prototype.text;
    vi.spyOn(PDFDocument.prototype, "addPage").mockImplementation(function (
      this: InstanceType<typeof PDFDocument>,
      ...args
    ) {
      page += 1;
      return addPage.apply(this, args);
    });
    vi.spyOn(PDFDocument.prototype, "text").mockImplementation(function (
      this: InstanceType<typeof PDFDocument>,
      ...args: unknown[]
    ) {
      const [words, x, y] = args as [string, number, number];
      if (y < 760) drawn.push({ page, text: words, x, y });
      return text.apply(this, args as Parameters<typeof text>);
    });
    await pdfOf(rule);
    vi.restoreAllMocks();
    return drawn;
  }

  const sentence = "Anyone may ask a question before the group decides. ";
  /** Cards that push the next one down the page by one line at a time. */
  const cardsBefore = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      title: `Before ${index}`,
      lines: [{ body: "One line." }],
    }));
  const section = (cards: RuleExportDocument["sections"][number]["cards"]) => ({
    sections: [{ title: "Conflict management", cards }],
  });

  const agreed = (how: string) => ({
    agreement: { recorded: true, date: "25 April", how, changed: false },
  });

  it("reads the agreement right after the description, clear of the mark", async () => {
    const lines = await drawnLines(agreed("By vote.\nNobody was against."));
    const words = lines.map((line) => line.text);
    const from = words.indexOf("We grow food together.");
    expect(words.slice(from, from + 4)).toEqual([
      "We grow food together.",
      "Agreed 25 April. By vote.",
      "Nobody was against.",
      "Values",
    ]);
    expect(new Set(lines.slice(from - 1, from + 3).map(({ x }) => x)).size).toBe(
      1,
    );
    expect(lines[from].x).toBeCloseTo(((16.9 + 25.4) * 72) / 25.4, 3);
  });

  it("puts the agreement under the name when there is no description", async () => {
    const words = (await drawnLines({ summary: "" })).map(({ text }) => text);
    expect(words[words.indexOf("Elm Street Garden") + 1]).toBe(
      "Not yet agreed",
    );
  });

  it("starts every line of the agreement at the same edge, whichever way it runs", async () => {
    const lines = await drawnLines(agreed("הצבענו.\nכולם הסכימו."));
    const start = lines.findIndex((line) => line.text.startsWith("Agreed"));
    // The Hebrew's full stop stands left of it.
    expect(lines[start + 1].text).toBe(".");
    const next = lines.find(({ y }) => y > lines[start].y);
    expect(next?.x).toBeCloseTo(lines[start].x, 3);
  });

  it("runs a long description and agreement on to the next page beside the mark", async () => {
    const how = Array.from({ length: 60 }, (_, index) => `Line ${index}.`);
    const lines = (await drawnLines(agreed(how.join("\n")))).filter((line) =>
      line.text.includes("Line "),
    );
    expect(lines).toHaveLength(60);
    expect(new Set(lines.map(({ x }) => x)).size).toBe(1);
    expect(new Set(lines.map(({ page }) => page))).toEqual(new Set([1, 2]));
    expect(Math.max(...lines.map(({ y }) => y))).toBeLessThan(792 - 45);
  });

  it("stops a paragraph at 490 wide on the same page and margins", async () => {
    const lines = await drawnLines(
      section([{ title: "Hearing", lines: [{ body: sentence.repeat(6) }] }]),
    );
    const doc = new PDFDocument({ font: "", margin: 0 });
    doc.registerFont("body", await readPdfFont("Inter-400"));
    const body = lines.filter((line) => /question|decides/.test(line.text));
    expect(body.length).toBeGreaterThan(2);
    for (const { text, x } of body) {
      expect(x).toBeCloseTo((16.9 * 72) / 25.4, 3);
      const width = doc.font("body").fontSize(10.5).widthOfString(text);
      expect(width).toBeLessThanOrEqual(490 * 0.75);
    }
  });

  it("runs a long agreement on to the next page and leaves no line alone", async () => {
    for (let before = 8; before < 20; before += 1) {
      const lines = await drawnLines(
        section([
          ...cardsBefore(before),
          { title: "Hearing", lines: [{ body: sentence.repeat(9) }] },
        ]),
      );
      const start = lines.findIndex((line) => line.text === "Hearing");
      const body = lines
        .slice(start + 1)
        .filter((line) => /question|decides|group|Anyone/.test(line.text));
      const perPage = new Map<number, number>();
      for (const { page } of body) {
        perPage.set(page, (perPage.get(page) ?? 0) + 1);
      }
      for (const count of perPage.values()) {
        expect(count).toBeGreaterThanOrEqual(2);
      }
      expect(body[1].page).toBe(lines[start].page);
    }
  });

  it("counts two short paragraphs as the two lines under a heading", async () => {
    let moved = 0;
    for (let before = 8; before < 24; before += 1) {
      const lines = await drawnLines(
        section([
          ...cardsBefore(before),
          {
            title: "Hearing",
            lines: [{ body: "First short." }, { body: "Second short." }],
          },
        ]),
      );
      const page = (text: string) =>
        lines.find((line) => line.text === text)?.page;
      expect(page("First short.")).toBe(page("Hearing"));
      expect(page("Second short.")).toBe(page("Hearing"));
      if (page("Hearing") !== page(`Before ${before - 1}`)) moved += 1;
    }
    expect(moved).toBeGreaterThan(0);
  });
});

describe("the PDF's lines", () => {
  it.each([
    ["Привет, Ελληνικά, Tiếng Việt", "Inter-400"],
    ["שלום", "Hebrew"],
    ["नमस्ते", "Devanagari"],
    ["我们，（可以）。", "CJK"],
    ["ようこそ", "CJK"],
    ["환영합니다", "Hangul"],
    ["ยินดีต้อนรับ", "Thai"],
    ["স্বাগত", "Bengali"],
    ["வரவேற்பு", "Tamil"],
    ["🌱", "Emoji"],
  ])("sets %s in one font that has every letter", async (text, font) => {
    const [line] = await linesOf(text);
    expect(new Set(line.atoms.map((atom) => atom.font))).toEqual(
      new Set([font]),
    );
    expect(line.atoms.map((atom) => atom.text).join("")).not.toContain("□");
  });

  it("orders right-to-left words from the right and turns their brackets", async () => {
    const [line] = await linesOf("שלום (Garden 2026) עולם");
    expect(line.rightToLeft).toBe(true);
    const seen = line.atoms.map((atom) => atom.text.trim()).filter(Boolean);
    // First in the array is furthest left on the page.
    expect(seen[0]).toBe("עולם");
    expect(seen.at(-1)).toBe("שלום");
    expect(seen).toContain("Garden 2026");
    expect(seen.indexOf("(")).toBeLessThan(seen.indexOf("Garden 2026"));
    expect(seen.indexOf(")")).toBeGreaterThan(seen.indexOf("Garden 2026"));
    expect(line.needsActualText).toBe(true);
    expect(line.text).toBe("שלום (Garden 2026) עולם");
  });

  it("turns Arabic signs around that the font's own table does not know", async () => {
    const [line] = await linesOf("\u0870\u0871");
    expect(line.atoms.map((atom) => atom.text)).toEqual(["\u0871\u0870"]);
  });

  it("breaks Thai between words and keeps every letter", async () => {
    const text = "เราปลูกอาหารด้วยกันทุกวันเสาร์และยินดีต้อนรับทุกคน".repeat(3);
    const lines = await linesOf(text, 200);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((line) => line.text).join("")).toBe(text);
    for (const line of lines) expect(line.width).toBeLessThanOrEqual(200);
  });

  it("breaks a word that is wider than the page", async () => {
    const word = "averylongword".repeat(20);
    const lines = await linesOf(word, 200);
    expect(lines.map((line) => line.text).join("")).toBe(word);
    for (const line of lines) expect(line.width).toBeLessThanOrEqual(200);
  });

  it("keeps every letter of a long paragraph with a long word in it", async () => {
    const text = `${"We share tools. ".repeat(40)}${"tools".repeat(600)} ${"We share seeds. ".repeat(40)}end`;
    const lines = await linesOf(text, 200);
    const letters = lines.map((line) => line.text).join("");
    expect(letters.replaceAll(" ", "")).toBe(text.replaceAll(" ", ""));
    for (const line of lines) expect(line.width).toBeLessThanOrEqual(200);
  });

  it("lets other work in between the steps of a long text", async () => {
    const type = await typesetter([{ text: "Tools", style: "regular" }]);
    let now = performance.now();
    const clock = vi
      .spyOn(performance, "now")
      .mockImplementation(() => (now += 1));
    let turns = 0;
    let done = false;
    const others = () => {
      if (done) return;
      turns += 1;
      setImmediate(others);
    };
    setImmediate(others);
    await type.layout(
      [{ text: "We share tools. ".repeat(100), style: "regular" }],
      10,
      200,
    );
    done = true;
    clock.mockRestore();
    expect(turns).toBeGreaterThan(10);
  });

  describe("what stays of a word that was set", () => {
    const words = [
      "We share tools.",
      "نتشارك الأدوات (كلها)",
      "আমরা সরঞ্জাম ভাগ করি",
      "யாம் கருவிகளைப் பகிர்கிறோம்",
      "យើងចែករំលែកឧបករណ៍",
      "हम औज़ार साझा करते हैं",
      "我们共享工具。",
    ];
    type SetWords = {
      _font: { layoutCache: Record<string, object>; layoutRun: unknown };
    };

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each(words)("is only what is drawn: %s", async (text) => {
      const doc = new PDFDocument({ autoFirstPage: true, margin: 0 });
      const type = createPdfTypesetter(doc, readPdfFont);
      const spans: PdfSpan[] = [{ text, style: "regular" }];
      await type.prepare(spans);
      await type.layout(spans, 10, 480);
      const kept = Object.values(
        (doc as unknown as SetWords)._font.layoutCache,
      );
      expect(kept.length).toBeGreaterThan(0);
      for (const word of kept) {
        expect(Object.keys(word).sort()).toEqual([
          "advanceWidth",
          "glyphs",
          "positions",
        ]);
      }
    });

    it("gives the same file as all that pdfkit would keep", async () => {
      // The time of writing is in the file.
      vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 0, 5) });
      const rule: Partial<RuleExportDocument> = {
        title: words[1],
        sections: words.map((title) => ({
          title,
          // Twice, so that a word is also drawn from what was kept.
          cards: [
            { title, lines: words.concat(words).map((body) => ({ body })) },
          ],
        })),
      };
      const ours = await pdfOf(rule);

      const doc = new PDFDocument({ autoFirstPage: true, margin: 0 });
      doc.registerFont("any", await readPdfFont("Inter-400")).font("any");
      const everyFont = Object.getPrototypeOf(
        (doc as unknown as SetWords)._font,
      );
      const own = Object.getOwnPropertyDescriptor(everyFont, "layoutRun")!;
      let left = 0;
      Object.defineProperty(everyFont, "layoutRun", {
        configurable: true,
        get: () => own.value,
        set: () => {
          left += 1;
        },
      });
      try {
        const theirs = await pdfOf(rule);
        expect(left).toBe(theirs.loaded.length);
        expect(ours.raw === theirs.raw).toBe(true);
      } finally {
        Object.defineProperty(everyFont, "layoutRun", own);
      }
    });
  });

  it("keeps the writer's own line breaks", async () => {
    const lines = await linesOf("One\r\nTwo\n\nThree");
    expect(lines.map((line) => line.text)).toEqual(["One", "Two", "Three"]);
  });

  it("prints a box for a letter no font has, and still reads the letter out", async () => {
    const [line] = await linesOf("Old 𓀀 sign");
    expect(line.atoms.map((atom) => atom.text).join("")).toBe("Old □ sign");
    expect(line.text).toBe("Old 𓀀 sign");
    expect(line.needsActualText).toBe(true);
  });

  it("writes the same file from the part of pdfkit that browsers get", async () => {
    vi.resetModules();
    vi.doMock(
      "pdfkit",
      () => import("../../../node_modules/pdfkit/js/pdfkit.browser.mjs"),
    );
    const inBrowser = await import("../../../lib/create/ruleExportPdf");
    const bytes = await inBrowser.ruleExportDocumentToPdfBytes(
      baseRule,
      readPdfFont,
    );
    vi.doUnmock("pdfkit");
    expect(Buffer.from(bytes).toString("latin1")).toContain("/Type /Catalog");
  });
});
