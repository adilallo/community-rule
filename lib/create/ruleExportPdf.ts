import PDFDocument from "pdfkit";

import exportCopy from "../../messages/en/create/export.json";
import {
  COMMUNITY_MARK_LETTER_SIZE,
  COMMUNITY_MARK_SIZE,
} from "./communityMark";
import {
  RULE_TEXT,
  agreementWords,
  type RuleExportCard,
  type RuleExportDocument,
} from "./ruleExportModel";
import {
  createPdfTypesetter,
  type PdfDocument,
  type PdfFontLoader,
  type PdfSpan,
  type PdfTextLine,
} from "./ruleExportPdfText";

const POINTS_PER_MM = 72 / 25.4;
const mm = (value: number): number => value * POINTS_PER_MM;

/** The printed page is measured in CSS pixels, 96 to the inch. */
const px = (value: number): number => value * 0.75;

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = mm(16.9);
const MARGIN_TOP = mm(12.7);
const FOOTER_BASELINE = PAGE_H - mm(9.5);
const CONTENT_BOTTOM = PAGE_H - mm(16);
const CONTENT_W = PAGE_W - 2 * MARGIN_X;
const HEADER_INDENT = mm(25.4);
const MARK_SIZE = mm(19);
const MARK_SCALE = MARK_SIZE / COMMUNITY_MARK_SIZE;
const LOGO_RING = px(2);
const HEADER_GAP = px(32);
const DIVIDER_GAP = px(16);

const INK = "#141414";
const FOOTER_INK = "#464646";

const SIZE = {
  name: px(32),
  part: px(24),
  card: px(16),
  small: px(RULE_TEXT.small.size),
} as const;

export type PdfBlock = { lines: PdfTextLine[]; gapAfter: number };

type Block = PdfBlock & {
  tag: "H1" | "H2" | "H3" | "P";
  spans: PdfSpan[];
};

/** A page may hold this many lines of a paragraph, never one on its own. */
const MIN_LINES = 2;

export const linesHeight = (lines: readonly PdfTextLine[]): number =>
  lines.reduce((sum, line) => sum + line.height, 0);

/** The first lines that must share a page. */
const openingLines = (lines: readonly PdfTextLine[]): readonly PdfTextLine[] =>
  lines.length < 2 * MIN_LINES ? lines : lines.slice(0, MIN_LINES);

/** Height of a heading with at least two lines of the text under it. */
export function openingHeight([
  title,
  ...paragraphs
]: readonly PdfBlock[]): number {
  let height = linesHeight(title.lines) + title.gapAfter;
  let count = 0;
  for (const { lines, gapAfter } of paragraphs) {
    const opening = openingLines(lines);
    height += linesHeight(opening);
    count += opening.length;
    if (count >= MIN_LINES) break;
    height += gapAfter;
  }
  return height;
}

/** How many lines of a paragraph go on a page with this much room left. */
export function linesThatFit(
  lines: readonly PdfTextLine[],
  room: number,
): number {
  let fits = 0;
  let height = 0;
  while (fits < lines.length && height + lines[fits].height <= room) {
    height += lines[fits].height;
    fits += 1;
  }
  if (fits === lines.length) return fits;
  fits = Math.min(fits, lines.length - MIN_LINES);
  return fits < MIN_LINES ? 0 : fits;
}

export function agreementLines(
  agreement: NonNullable<RuleExportDocument["agreement"]>,
): string[] {
  const words = agreementWords(agreement);
  return agreement.recorded && agreement.how ? [words, agreement.how] : [words];
}

export const plain = (text: string): PdfSpan[] => [{ text, style: "regular" }];

export const cardSpans = (card: RuleExportCard): PdfSpan[][] =>
  card.lines.map((line) =>
    line.lead
      ? [{ text: `${line.lead} `, style: "strong" }, ...plain(line.body)]
      : plain(line.body),
  );

/**
 * To be called before anything is drawn: pdfkit holds on to all it has written
 * until someone listens.
 */
export function collectBytes(doc: PdfDocument): () => Promise<Uint8Array> {
  let bytes = new Uint8Array(64 * 1024);
  let length = 0;
  doc.on("data", (chunk: Uint8Array) => {
    if (length + chunk.byteLength > bytes.byteLength) {
      const longer = new Uint8Array(2 * (length + chunk.byteLength));
      longer.set(bytes);
      bytes = longer;
    }
    bytes.set(chunk, length);
    length += chunk.byteLength;
  });
  return () =>
    new Promise((resolve, reject) => {
      doc.on("end", () => resolve(bytes.slice(0, length)));
      doc.on("error", reject);
      doc.end();
    });
}

export async function ruleExportDocumentToPdfBytes(
  rule: RuleExportDocument,
  loadFont: PdfFontLoader,
  logo: Uint8Array | null = null,
): Promise<Uint8Array> {
  const doc = new PDFDocument({
    size: "LETTER",
    // The browser build has no Helvetica, pdfkit's own default, and stops without it.
    font: "",
    margin: 0,
    autoFirstPage: false,
    pdfVersion: "1.7",
    lang: "en",
    tagged: true,
    displayTitle: true,
    info: { Title: rule.title, Creator: "CommunityRule" },
  });
  const finish = collectBytes(doc);
  const type = createPdfTypesetter(doc, loadFont);

  const heading = (text: string): PdfSpan[] => [{ text, style: "heading" }];
  const block = async (
    tag: Block["tag"],
    spans: PdfSpan[],
    size: number,
    gapAfter: number,
    width = CONTENT_W,
  ): Promise<Block> => ({
    tag,
    spans,
    gapAfter,
    lines: await type.layout(spans, size, width),
  });

  const paragraph = (
    spans: PdfSpan[],
    text: keyof typeof RULE_TEXT,
    gapAfter: number,
    width = CONTENT_W,
  ): Promise<Block> =>
    block(
      "P",
      spans,
      px(RULE_TEXT[text].size),
      gapAfter,
      Math.min(px(RULE_TEXT[text].measure), width),
    );

  const markLetter: PdfSpan[] = [{ text: rule.mark.letter, style: "mark" }];
  const agreement = rule.agreement ? agreementLines(rule.agreement) : [];
  const takeaway: PdfSpan[] = [
    ...plain(`${rule.takeaway} `),
    {
      // Broken over two lines, a screen reader hears two links.
      text: rule.takeawayLink.replace(/ /g, "\u00a0"),
      style: "regular",
      href: rule.takeawayUrl,
    },
  ];

  await type.prepare([
    ...heading(rule.title),
    ...(logo ? [] : markLetter),
    ...plain(`${rule.summary} ${rule.credit} 0123456789`),
    ...heading(exportCopy.agreementHeading),
    ...agreement.flatMap(plain),
    ...rule.sections.flatMap((section) => [
      ...heading(section.title),
      ...section.cards.flatMap((card) => [
        ...heading(card.title),
        ...cardSpans(card).flat(),
      ]),
    ]),
    ...takeaway,
  ]);

  const root = doc.struct("Document");
  doc.addStructure(root);

  const [credit] = await type.layout(plain(rule.credit), SIZE.small, CONTENT_W);
  let y = MARGIN_TOP;
  let pageNumber = 0;

  /** Outside the tagged text, so a screen reader never hears the footer. */
  async function drawFooter(): Promise<void> {
    const [number] = await type.layout(
      plain(String(pageNumber)),
      SIZE.small,
      CONTENT_W,
    );
    doc.markContent("Artifact", { type: "Pagination" });
    doc.fillColor(FOOTER_INK);
    drawLineAt(credit, MARGIN_X, FOOTER_BASELINE);
    drawLineAt(number, PAGE_W - MARGIN_X - number.width, FOOTER_BASELINE);
    doc.endMarkedContent();
    doc.fillColor(INK).strokeColor(INK);
  }

  async function addPage(): Promise<void> {
    await type.letOthersIn();
    doc.addPage();
    pageNumber += 1;
    y = MARGIN_TOP;
    await drawFooter();
  }

  async function keepTogether(height: number): Promise<void> {
    if (y + height > CONTENT_BOTTOM && y > MARGIN_TOP) await addPage();
  }

  function drawLineAt(line: PdfTextLine, x: number, baseline: number): void {
    let at = x;
    for (const atom of line.atoms) {
      at = type.drawAtom(atom, at, baseline, line.size);
    }
  }

  function drawLine(
    line: PdfTextLine,
    x: number,
    width: number,
    element: ReturnType<PdfDocument["struct"]>,
    tag: string,
  ): void {
    const baseline = y + line.ascent;
    let at = line.rightToLeft ? x + width - line.width : x;
    const written = line.atoms.filter((atom) => !atom.href);
    if (written.length > 0) {
      element.add(doc.markStructureContent(tag));
      if (line.needsActualText) {
        doc.markContent("Span", { actual: line.text });
      }
      for (const atom of written) {
        at = type.drawAtom(atom, at, baseline, line.size);
      }
      if (line.needsActualText) doc.endMarkedContent();
      doc.endMarkedContent();
    }
    for (const atom of line.atoms) {
      if (!atom.href) continue;
      const link = doc.struct("Link");
      element.add(link);
      link.add(doc.markStructureContent("Link"));
      const end = type.drawAtom(atom, at, baseline, line.size);
      doc
        .lineWidth(line.size * 0.06)
        .moveTo(at, baseline + line.size * 0.15)
        .lineTo(end, baseline + line.size * 0.15)
        .stroke();
      doc.endMarkedContent();
      doc.link(at, y, end - at, line.height, atom.href, {
        structParent: link,
        // pdfkit writes a primitive string as a PDF name, not as text.
        Contents: new String(atom.href) as string,
      } as Parameters<PdfDocument["link"]>[5]);
      link.end();
      at = end;
    }
    y += line.height;
  }

  async function drawBlock(
    { tag, lines, gapAfter }: Block,
    x = MARGIN_X,
    width = CONTENT_W,
  ): Promise<void> {
    const element = doc.struct(tag);
    root.add(element);
    let rest = lines;
    while (rest.length > 0) {
      const fits = linesThatFit(rest, CONTENT_BOTTOM - y);
      rest
        .slice(0, fits)
        .forEach((line) => drawLine(line, x, width, element, tag));
      rest = rest.slice(fits);
      if (rest.length > 0) await addPage();
    }
    element.end();
    y += gapAfter;
  }

  function drawLogo(jpeg: Uint8Array): void {
    const radius = MARK_SIZE / 2;
    doc
      .save()
      .circle(MARGIN_X + radius, y + radius, radius)
      .clip()
      .image(new Uint8Array(jpeg).buffer, MARGIN_X, y, {
        width: MARK_SIZE,
        height: MARK_SIZE,
      })
      .restore();
    doc
      .lineWidth(LOGO_RING)
      .circle(MARGIN_X + radius, y + radius, radius - LOGO_RING / 2)
      .stroke();
  }

  function drawDivider(): void {
    doc.markContent("Artifact", { type: "Layout" });
    doc
      .lineWidth(mm(0.25))
      .moveTo(MARGIN_X, y)
      .lineTo(PAGE_W - MARGIN_X, y)
      .stroke();
    doc.endMarkedContent();
    y += DIVIDER_GAP;
  }

  async function drawMark(): Promise<void> {
    doc
      .save()
      .translate(MARGIN_X, y)
      .scale(MARK_SCALE)
      .path(rule.mark.shape)
      .fill("#000000")
      .restore();
    const [letter] = await type.layout(
      markLetter,
      COMMUNITY_MARK_LETTER_SIZE * MARK_SCALE,
      CONTENT_W,
    );
    // A box in place of a letter no font has would say nothing here.
    if (!letter || letter.missing) return;
    doc.fillColor("#ffffff").strokeColor("#ffffff");
    drawLineAt(
      letter,
      MARGIN_X + (MARK_SIZE - letter.width) / 2,
      y + rule.mark.baseline * MARK_SCALE,
    );
    doc.fillColor(INK).strokeColor(INK);
  }

  await addPage();

  const headerWidth = CONTENT_W - HEADER_INDENT;
  const headerX = MARGIN_X + HEADER_INDENT;
  doc.markContent("Artifact", { type: "Layout" });
  if (logo) drawLogo(logo);
  else await drawMark();
  doc.endMarkedContent();
  const markBottom = y + MARK_SIZE;
  await drawBlock(
    await block("H1", heading(rule.title), SIZE.name, mm(1.5), headerWidth),
    headerX,
    headerWidth,
  );
  if (rule.summary.length > 0) {
    await drawBlock(
      await paragraph(plain(rule.summary), "summary", 0, headerWidth),
      headerX,
      headerWidth,
    );
  }
  y = (pageNumber === 1 ? Math.max(y, markBottom) : y) + HEADER_GAP;

  if (rule.agreement) {
    const blocks = [
      await block(
        "H2",
        heading(exportCopy.agreementHeading),
        SIZE.part,
        mm(1.5),
      ),
    ];
    for (const text of agreement) {
      blocks.push(await paragraph(plain(text), "body", mm(1.5)));
    }
    await keepTogether(DIVIDER_GAP + openingHeight(blocks));
    drawDivider();
    for (const item of blocks) await drawBlock(item);
    y += mm(2);
  }

  for (const section of rule.sections) {
    const title = await block("H2", heading(section.title), SIZE.part, mm(2));
    const cards: Block[][] = [];
    for (const card of section.cards) {
      const blocks = [
        await block("H3", heading(card.title), SIZE.card, mm(0.8)),
      ];
      for (const spans of cardSpans(card)) {
        blocks.push(await paragraph(spans, "body", mm(1.5)));
      }
      cards.push(blocks);
    }
    await keepTogether(
      DIVIDER_GAP + openingHeight([title]) + openingHeight(cards[0]),
    );
    drawDivider();
    await drawBlock(title);
    const bookmark = doc.outline.addItem(section.title, { expanded: true });
    for (const [index, card] of section.cards.entries()) {
      await keepTogether(openingHeight(cards[index]));
      const [name, ...lines] = cards[index];
      await drawBlock(name);
      bookmark.addItem(card.title);
      for (const line of lines) await drawBlock(line);
      y += mm(1.5);
    }
    y += mm(1.5);
  }

  const closing = await paragraph(takeaway, "small", 0);
  y += mm(2);
  await keepTogether(linesHeight(closing.lines));
  await drawBlock(closing);

  root.end();
  return finish();
}
