import bidiFactory from "bidi-js";
import { LineBreaker } from "linebreak";
import type PDFDocument from "pdfkit";

export type PdfDocument = InstanceType<typeof PDFDocument>;

/**
 * `strong` is for a card part's label, `heading` for names, `title` for large
 * names on a cover, `mark` for the letter in a mark.
 */
export type PdfTextStyle = "regular" | "strong" | "heading" | "title" | "mark";

export type PdfSpan = { text: string; style: PdfTextStyle; href?: string };

/** Reads one file of `public/fonts/pdf`, named without its `.woff`. */
export type PdfFontLoader = (_file: string) => Promise<Uint8Array>;

/** A stretch drawn in one call: one font, one direction, one link. */
type Atom = {
  text: string;
  font: string;
  level: number;
  width: number;
  /** Fallback fonts come in one weight, so bold is drawn as an outline. */
  embolden: boolean;
  href?: string;
};

export type PdfTextLine = {
  /** In the order the eye meets them, left to right. */
  atoms: Atom[];
  text: string;
  width: number;
  rightToLeft: boolean;
  /** Height above the baseline. */
  ascent: number;
  height: number;
  size: number;
  /**
   * The drawn glyphs do not read back as the writer's letters: another order,
   * or shapes that stand for several letters.
   */
  needsActualText: boolean;
  /** A box stands in for a letter no font has. */
  missing: boolean;
};

type Glyphs = {
  hasGlyphForCodePoint(_codePoint: number): boolean;
  layout(_text: string): { direction: "ltr" | "rtl" };
};

type SetWord = { glyphs: unknown; positions: unknown; advanceWidth: number };

/** pdfkit keeps the parsed font here and publishes no other way to ask it. */
type CurrentFont = {
  font: Glyphs;
  ascender: number;
  descender: number;
  /** Every word it has set, letter by letter. */
  layoutCache?: Record<string, unknown>;
  layoutRun(_text: string, _features?: unknown): SetWord;
};

type Cluster = {
  text: string;
  /** No font has it, so a box stands in and the letter is not lost silently. */
  missing: boolean;
  start: number;
  font: string;
  style: PdfTextStyle;
  href?: string;
};

const STYLE_FONTS: Record<PdfTextStyle, readonly string[]> = {
  regular: ["Inter-400"],
  strong: ["Inter-500"],
  heading: ["Bricolage-700", "Inter-700"],
  title: ["Bricolage-500", "Inter-500"],
  mark: ["Inter-700"],
};

const MAIN_FONTS = new Set(Object.values(STYLE_FONTS).flat());

const SCRIPT_FONTS: ReadonlyArray<readonly [string, RegExp]> = [
  ["Arabic", /\p{scx=Arabic}/u],
  ["Hebrew", /\p{scx=Hebrew}/u],
  ["Devanagari", /\p{scx=Devanagari}/u],
  [
    "CJK",
    // Full-width punctuation belongs to no script.
    /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Bopomofo}\u3000-\u303f\uff00-\uffef]/u,
  ],
  ["Hangul", /\p{scx=Hangul}/u],
  ["Thai", /\p{scx=Thai}/u],
  ["Bengali", /\p{scx=Bengali}/u],
  ["Tamil", /\p{scx=Tamil}/u],
  ["Telugu", /\p{scx=Telugu}/u],
  ["Gujarati", /\p{scx=Gujarati}/u],
  ["Gurmukhi", /\p{scx=Gurmukhi}/u],
  ["Kannada", /\p{scx=Kannada}/u],
  ["Malayalam", /\p{scx=Malayalam}/u],
  ["Oriya", /\p{scx=Oriya}/u],
  ["Sinhala", /\p{scx=Sinhala}/u],
  ["Khmer", /\p{scx=Khmer}/u],
  ["Lao", /\p{scx=Lao}/u],
  ["Myanmar", /\p{scx=Myanmar}/u],
  ["Tibetan", /\p{scx=Tibetan}/u],
  ["Ethiopic", /\p{scx=Ethiopic}/u],
  ["Armenian", /\p{scx=Armenian}/u],
  ["Georgian", /\p{scx=Georgian}/u],
  ["Cherokee", /\p{scx=Cherokee}/u],
  ["CanadianAboriginal", /\p{scx=Canadian_Aboriginal}/u],
  ["Syriac", /\p{scx=Syriac}/u],
  ["Thaana", /\p{scx=Thaana}/u],
  ["Nko", /\p{scx=Nko}/u],
  ["Adlam", /\p{scx=Adlam}/u],
  ["Tifinagh", /\p{scx=Tifinagh}/u],
  ["OlChiki", /\p{scx=Ol_Chiki}/u],
  ["MeeteiMayek", /\p{scx=Meetei_Mayek}/u],
];

const EMOJI =
  /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u;
const SPACES = /^\s+$/u;
/** Joiners and direction marks: they shape the text and print nothing. */
const INVISIBLE = /\p{Default_Ignorable_Code_Point}/u;
/** Soft hyphens and direction marks that some fonts draw a mark for. */
const NEVER_DRAWN = /[\u00ad\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/gu;
/** Written with no spaces between words, so only a dictionary finds a break. */
const NO_SPACE_SCRIPTS =
  /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+/gu;

const BOX = "□";
const BOX_FONT = "Inter-400";

type Direction = "ltr" | "rtl" | "undecided";

const RIGHT_TO_LEFT_LETTER = "\u05D0";

const LINE_HEIGHT = 1.4;

/** Long work lets other work in between this often. */
const WORK_MS = 50;

/** How many letters of measured text to keep the widths of. */
const WIDTH_LETTERS = 500_000;
/** pdfkit keeps every word it has set. Its list is emptied after this many letters. */
const PDFKIT_LETTERS = 200_000;
/** So many letters are nearly always wider than a line. */
const MANY_LETTERS = 2_000;

function nextTurn(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof setImmediate === "function") {
      setImmediate(resolve);
      return;
    }
    // A timer comes only once a second in a tab nobody looks at.
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

function cleanText(text: string): string {
  return text
    .replace(/\r\n?|[\u0085\u2028\u2029]/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[^\P{Cc}\n]/gu, "");
}

function fallbackFonts(cluster: string): string[] {
  const scripts = SCRIPT_FONTS.filter(([, script]) => script.test(cluster)).map(
    ([file]) => file,
  );
  return EMOJI.test(cluster)
    ? [...scripts, "Emoji", "Symbols"]
    : [...scripts, "Symbols", "Emoji"];
}

/** Offsets a line may end at. */
function breakOffsets(text: string): Set<number> {
  const offsets = new Set<number>();
  for (const { position } of new LineBreaker(text)) offsets.add(position);
  for (const run of text.matchAll(NO_SPACE_SCRIPTS)) {
    const words = new Intl.Segmenter("en", { granularity: "word" });
    for (const word of words.segment(run[0])) {
      if (word.index > 0) offsets.add(run.index + word.index);
    }
  }
  return offsets;
}

/** Turns stretches from the order they are read into the order they are seen. */
function inVisualOrder(atoms: Atom[]): Atom[] {
  const ordered = [...atoms];
  const highest = Math.max(0, ...atoms.map((atom) => atom.level));
  for (let level = highest; level > 0; level -= 1) {
    let start = 0;
    while (start < ordered.length) {
      let end = start;
      while (end < ordered.length && ordered[end].level >= level) end += 1;
      if (end > start) {
        ordered.splice(start, end - start, ...ordered.slice(start, end).reverse());
      }
      start = Math.max(end, start + 1);
    }
  }
  return ordered;
}

/**
 * Chooses fonts, breaks lines and orders mixed directions for the PDF.
 * pdfkit's own layout uses one font for a whole text and cannot order
 * right-to-left words.
 */
export function createPdfTypesetter(
  doc: PdfDocument,
  loadFont: PdfFontLoader,
) {
  const bidi = bidiFactory();
  const loaded = new Map<string, Glyphs>();
  const directions = new Map<string, Direction>();
  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  let workingSince = performance.now();
  const widths = new Map<string, number>();
  let widthLetters = 0;
  let pdfkitLetters = 0;

  /** To be awaited between the steps of long work. */
  async function letOthersIn(): Promise<void> {
    if (performance.now() - workingSince < WORK_MS) return;
    await nextTurn();
    workingSince = performance.now();
  }

  /** The same answer as from setting the whole text. */
  function directionOf(file: string, text: string): "ltr" | "rtl" {
    for (const character of text) {
      let direction = directions.get(character);
      if (!direction) {
        direction = directionFrom(loaded.get(file) as Glyphs, character);
        directions.set(character, direction);
      }
      if (direction !== "undecided") return direction;
    }
    return "ltr";
  }

  /**
   * The font's own table says which characters decide, and it is older than the
   * one behind `\p{Script}`: asking the regex turns some Arabic signs around.
   */
  function directionFrom(font: Glyphs, character: string): Direction {
    if (font.layout(character).direction === "rtl") return "rtl";
    const next = font.layout(character + RIGHT_TO_LEFT_LETTER).direction;
    return next === "rtl" ? "undecided" : "ltr";
  }

  function selectFont(font: string): CurrentFont {
    doc.font(font);
    return (doc as unknown as { _font: CurrentFont })._font;
  }

  function widthOf(text: string, font: string, size: number): number {
    const key = `${font} ${size} ${text}`;
    let width = widths.get(key);
    if (width !== undefined) return width;
    makeRoomFor(text);
    selectFont(font);
    width = doc.fontSize(size).widthOfString(text);
    widthLetters += text.length;
    if (widthLetters > WIDTH_LETTERS) {
      widthLetters = text.length;
      widths.clear();
    }
    widths.set(key, width);
    return width;
  }

  /** To be called with every text pdfkit is about to set. */
  function makeRoomFor(text: string): void {
    pdfkitLetters += text.length;
    if (pdfkitLetters <= PDFKIT_LETTERS) return;
    pdfkitLetters = text.length;
    for (const file of loaded.keys()) {
      selectFont(file).layoutCache = Object.create(null);
    }
  }

  async function load(file: string): Promise<void> {
    if (loaded.has(file)) return;
    doc.registerFont(file, await loadFont(file));
    const current = selectFont(file);
    const layoutRun = current.layoutRun.bind(current);
    // pdfkit keeps every word it has set. fontkit's notes on how it shaped the
    // word would stay with it and take far more room. With any of these three
    // missing, words are drawn wrong or not at all.
    current.layoutRun = (text, features) => {
      const { glyphs, positions, advanceWidth } = layoutRun(text, features);
      return { glyphs, positions, advanceWidth };
    };
    loaded.set(file, current.font);
  }

  function covers(file: string, cluster: string): boolean {
    const font = loaded.get(file);
    if (!font) return false;
    return Array.from(cluster).every(
      (character) =>
        INVISIBLE.test(character) ||
        font.hasGlyphForCodePoint(character.codePointAt(0) as number),
    );
  }

  /** Loads the fonts this text needs, and no others. */
  async function prepare(spans: readonly PdfSpan[]): Promise<void> {
    const checked = new Set<string>();
    for (const { text, style } of spans) {
      const [mainFont, ...others] = STYLE_FONTS[style];
      await load(mainFont);
      for (const { segment: cluster } of segmenter.segment(cleanText(text))) {
        await letOthersIn();
        const key = `${style} ${cluster}`;
        if (checked.has(key) || SPACES.test(cluster)) continue;
        checked.add(key);
        for (const file of [
          mainFont,
          ...others,
          ...fallbackFonts(cluster),
          BOX_FONT,
        ]) {
          await load(file);
          if (covers(file, cluster)) break;
        }
      }
    }
  }

  function fontFor(
    cluster: string,
    style: PdfTextStyle,
    previous: string | undefined,
  ): string | undefined {
    const styleFonts = STYLE_FONTS[style];
    if (SPACES.test(cluster)) {
      // An emoji font's space is as wide as an emoji.
      return previous && previous !== "Emoji" ? previous : styleFonts[0];
    }
    const fallbacks = fallbackFonts(cluster);
    // A mark several scripts share stays in the font of the letters before it.
    if (previous && fallbacks.includes(previous)) {
      fallbacks.unshift(previous);
    }
    return [...styleFonts, ...fallbacks].find((file) => covers(file, cluster));
  }

  async function toClusters(spans: readonly PdfSpan[]): Promise<Cluster[]> {
    const clusters: Cluster[] = [];
    let offset = 0;
    for (const { text, style, href } of spans) {
      let previous: string | undefined;
      for (const { segment: cluster } of segmenter.segment(text)) {
        await letOthersIn();
        const font = fontFor(cluster, style, previous);
        clusters.push({
          text: cluster,
          missing: font === undefined,
          start: offset,
          font: font ?? BOX_FONT,
          style,
          href,
        });
        offset += cluster.length;
        previous = font;
      }
    }
    return clusters;
  }

  /** What pdfkit is handed so the glyphs land in the direction of `level`. */
  function drawnText(clusters: readonly Cluster[], level: number): string {
    const font = loaded.get(clusters[0].font) as Glyphs;
    const drawn = clusters.map(({ text, missing }) =>
      Array.from(missing ? BOX : text.replace(NEVER_DRAWN, ""))
        .filter(
          (character) =>
            !INVISIBLE.test(character) ||
            font.hasGlyphForCodePoint(character.codePointAt(0) as number),
        )
        .map((character) =>
          level % 2 === 1
            ? (bidi.getMirroredCharacter(character) ?? character)
            : character,
        )
        .join(""),
    );
    const text = drawn.join("");
    const direction = level % 2 === 1 ? "rtl" : "ltr";
    // The font reverses the letters of right-to-left scripts by itself and
    // leaves punctuation and digits as they come.
    return directionOf(clusters[0].font, text) === direction
      ? text
      : drawn.reverse().join("");
  }

  function toAtoms(
    clusters: readonly Cluster[],
    levels: Uint8Array,
    size: number,
  ): Atom[] {
    const groups: Cluster[][] = [];
    for (const cluster of clusters) {
      const group = groups.at(-1);
      const last = group?.at(-1);
      const joins =
        last &&
        last.font === cluster.font &&
        last.style === cluster.style &&
        last.href === cluster.href &&
        levels[last.start] === levels[cluster.start] &&
        // pdfkit sets words left to right, so each right-to-left word is its own.
        !(levels[last.start] % 2 === 1 && SPACES.test(last.text));
      if (group && joins) group.push(cluster);
      else groups.push([cluster]);
    }
    return groups.map((group) => {
      const { font, style, href, start } = group[0];
      const level = levels[start];
      const text = drawnText(group, level);
      return {
        text,
        font,
        level,
        width: widthOf(text, font, size),
        embolden:
          (style === "heading" || style === "mark") && !MAIN_FONTS.has(font),
        href,
      };
    });
  }

  async function layoutWriterLine(
    spans: readonly PdfSpan[],
    size: number,
    maxWidth: number,
    lineHeight: number,
  ): Promise<PdfTextLine[]> {
    const text = spans.map((span) => span.text).join("");
    const clusters = await toClusters(spans);
    const { levels, paragraphs } = bidi.getEmbeddingLevels(text);
    const rightToLeft = (paragraphs[0]?.level ?? 0) % 2 === 1;
    await letOthersIn();
    const offsets = breakOffsets(text);

    const widthBetween = (from: number, to: number): number =>
      toAtoms(clusters.slice(from, to), levels, size).reduce(
        (sum, atom) => sum + atom.width,
        0,
      );
    const withoutEndSpaces = (from: number, to: number): number => {
      let end = to;
      while (end > from && SPACES.test(clusters[end - 1].text)) end -= 1;
      return end;
    };

    const lines: PdfTextLine[] = [];
    const push = (from: number, to: number): void => {
      const end = withoutEndSpaces(from, to);
      const kept = clusters.slice(from, end);
      const atoms = toAtoms(kept, levels, size);
      let ascent = 0;
      let descent = 0;
      for (const font of new Set([
        STYLE_FONTS[spans[0].style][0],
        ...atoms.map((atom) => atom.font),
      ])) {
        const metrics = selectFont(font);
        ascent = Math.max(ascent, (metrics.ascender * size) / 1000);
        descent = Math.max(descent, (-metrics.descender * size) / 1000);
      }
      const missing = kept.some((cluster) => cluster.missing);
      const room = lineHeight - ascent - descent;
      // Only Inter and Bricolage have letters low enough for lines this close.
      const spare = atoms.every((atom) => MAIN_FONTS.has(atom.font))
        ? room
        : Math.max(0, room);
      lines.push({
        atoms: inVisualOrder(atoms),
        text: kept.map((cluster) => cluster.text).join(""),
        width: atoms.reduce((sum, atom) => sum + atom.width, 0),
        rightToLeft,
        ascent: ascent + spare / 2,
        height: ascent + descent + spare,
        size,
        needsActualText:
          atoms.some((atom) => atom.level > 0 || !MAIN_FONTS.has(atom.font)) ||
          missing,
        missing,
      });
    };

    let lineStart = 0;
    let lineWidth = 0;
    let pieceStart = 0;
    for (let index = 1; index <= clusters.length; index += 1) {
      const atEnd = index === clusters.length;
      if (!atEnd && !offsets.has(clusters[index].start)) continue;
      await letOthersIn();
      const visibleEnd = withoutEndSpaces(pieceStart, index);
      const early = Math.min(visibleEnd, pieceStart + MANY_LETTERS);
      let visible = widthBetween(pieceStart, early);
      if (visible <= maxWidth && early < visibleEnd) {
        visible = widthBetween(pieceStart, visibleEnd);
      }
      if (lineWidth + visible > maxWidth && pieceStart > lineStart) {
        push(lineStart, pieceStart);
        lineStart = pieceStart;
        lineWidth = 0;
      }
      if (visible > maxWidth) {
        // One word wider than the page: break it wherever it stops fitting.
        let apart = widthBetween(lineStart, lineStart + 1);
        for (let next = lineStart + 1; next < index; next += 1) {
          await letOthersIn();
          const own = widthBetween(next, next + 1);
          apart += own;
          // Set together, letters take up to an em or two more than one by one.
          if (apart <= maxWidth - 2 * size) continue;
          if (widthBetween(lineStart, next + 1) > maxWidth) {
            push(lineStart, next);
            lineStart = next;
            apart = own;
          }
        }
        lineWidth = widthBetween(lineStart, index);
      } else {
        lineWidth += widthBetween(pieceStart, index);
      }
      pieceStart = index;
    }
    push(lineStart, clusters.length);
    return lines;
  }

  /** Breaks text into lines, keeping the writer's own line breaks. */
  async function layout(
    spans: readonly PdfSpan[],
    size: number,
    maxWidth: number,
    lineHeight = size * LINE_HEIGHT,
  ): Promise<PdfTextLine[]> {
    const writerLines: PdfSpan[][] = [[]];
    for (const span of spans) {
      cleanText(span.text)
        .split("\n")
        .forEach((text, index) => {
          if (index > 0) writerLines.push([]);
          if (text.length > 0) writerLines.at(-1)?.push({ ...span, text });
        });
    }
    const lines: PdfTextLine[] = [];
    for (const line of writerLines) {
      if (line.length === 0) continue;
      lines.push(...(await layoutWriterLine(line, size, maxWidth, lineHeight)));
    }
    return lines;
  }

  /** Draws the stretch at the baseline and returns where the next one starts. */
  function drawAtom(atom: Atom, x: number, baseline: number, size: number): number {
    if (atom.text.length > 0) {
      makeRoomFor(atom.text);
      doc.font(atom.font).fontSize(size);
      if (atom.embolden) doc.lineWidth(size * 0.035);
      doc.text(atom.text, x, baseline, {
        baseline: "alphabetic",
        lineBreak: false,
        ...(atom.embolden ? { fill: true, stroke: true } : {}),
      });
    }
    return x + atom.width;
  }

  return { prepare, layout, drawAtom, letOthersIn };
}
