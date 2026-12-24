import PDFDocument from "pdfkit";

import exportCopy from "../../messages/en/create/export.json";
import type { RuleExportCard, RuleExportDocument } from "./ruleExportModel";
import {
  createPdfTypesetter,
  type PdfDocument,
  type PdfFontLoader,
  type PdfSpan,
  type PdfTextLine,
} from "./ruleExportPdfText";

const POINTS_PER_MM = 72 / 25.4;
const mm = (value: number): number => value * POINTS_PER_MM;

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = mm(16.9);
const MARGIN_TOP = mm(12.7);
const FOOTER_BASELINE = PAGE_H - mm(9.5);
const CONTENT_BOTTOM = PAGE_H - mm(16);
const CONTENT_W = PAGE_W - 2 * MARGIN_X;
const CONTENT_H = CONTENT_BOTTOM - MARGIN_TOP;
const HEADER_INDENT = mm(25.4);
const MARK_RADIUS = mm(9.5);

const INK = "#141414";
const FOOTER_INK = "#464646";

const SIZE = {
  name: 16,
  initials: 11,
  summary: 10,
  part: 14,
  card: 11,
  body: 9.5,
  small: 8,
} as const;

type Block = {
  tag: "H1" | "H2" | "H3" | "P";
  spans: PdfSpan[];
  lines: PdfTextLine[];
  gapAfter: number;
};

const linesHeight = (lines: readonly PdfTextLine[]): number =>
  lines.reduce((sum, line) => sum + line.height, 0);

const blocksHeight = (blocks: readonly Block[]): number =>
  blocks.reduce((sum, block) => sum + linesHeight(block.lines) + block.gapAfter, 0);

function agreementLines(
  agreement: NonNullable<RuleExportDocument["agreement"]>,
): string[] {
  if (!agreement.recorded) return [exportCopy.agreementNotYet];
  const agreed = agreement.date
    ? exportCopy.agreementAgreedOn.replace("{date}", agreement.date)
    : exportCopy.agreementAgreed;
  return agreement.how ? [agreed, agreement.how] : [agreed];
}

async function finishedBytes(doc: PdfDocument): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  await new Promise<void>((resolve, reject) => {
    doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
    doc.on("end", () => resolve());
    doc.on("error", reject);
    doc.end();
  });
  const bytes = new Uint8Array(
    chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0),
  );
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function ruleExportDocumentToPdfBytes(
  rule: RuleExportDocument,
  loadFont: PdfFontLoader,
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
  const type = createPdfTypesetter(doc, loadFont);

  const plain = (text: string): PdfSpan[] => [{ text, style: "regular" }];
  const heading = (text: string): PdfSpan[] => [{ text, style: "heading" }];
  const block = (
    tag: Block["tag"],
    spans: PdfSpan[],
    size: number,
    gapAfter: number,
    width = CONTENT_W,
  ): Block => ({ tag, spans, gapAfter, lines: type.layout(spans, size, width) });

  const cardSpans = (card: RuleExportCard): PdfSpan[][] =>
    card.lines.map((line) =>
      line.lead
        ? [{ text: `${line.lead} `, style: "strong" }, ...plain(line.body)]
        : plain(line.body),
    );
  const initialsSpan: PdfSpan = { text: rule.initials, style: "strong" };
  const agreement = rule.agreement ? agreementLines(rule.agreement) : [];
  const takeaway: PdfSpan[] = [
    ...plain(`${rule.takeaway} `),
    { text: rule.takeawayUrl, style: "regular", href: rule.takeawayUrl },
  ];

  await type.prepare([
    ...heading(rule.title),
    initialsSpan,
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

  let y = MARGIN_TOP;
  let pageNumber = 0;

  /** Outside the tagged text, so a screen reader never hears the footer. */
  function drawFooter(): void {
    const [credit] = type.layout(plain(rule.credit), SIZE.small, CONTENT_W);
    const [number] = type.layout(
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

  function addPage(): void {
    doc.addPage();
    pageNumber += 1;
    y = MARGIN_TOP;
    drawFooter();
  }

  function keepTogether(height: number): void {
    if (y + height > CONTENT_BOTTOM && y > MARGIN_TOP) addPage();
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

  function drawBlock(
    { tag, lines, gapAfter }: Block,
    x = MARGIN_X,
    width = CONTENT_W,
  ): void {
    const element = doc.struct(tag);
    root.add(element);
    for (const line of lines) {
      if (y + line.height > CONTENT_BOTTOM) addPage();
      drawLine(line, x, width, element, tag);
    }
    element.end();
    y += gapAfter;
  }

  /** Height that must fit under a heading so it is not left alone. */
  function openingHeight(blocks: readonly Block[]): number {
    const whole = blocksHeight(blocks);
    if (whole <= CONTENT_H) return whole;
    const [title, first] = blocks;
    return (
      blocksHeight([title]) + linesHeight((first?.lines ?? []).slice(0, 2))
    );
  }

  addPage();

  const headerWidth = CONTENT_W - HEADER_INDENT;
  const headerX = MARGIN_X + HEADER_INDENT;
  const [initials] = type.layout([initialsSpan], SIZE.initials, CONTENT_W);
  doc.markContent("Artifact", { type: "Layout" });
  doc
    .lineWidth(mm(0.5))
    .circle(MARGIN_X + MARK_RADIUS, y + MARK_RADIUS, MARK_RADIUS)
    .stroke();
  if (initials) {
    drawLineAt(
      initials,
      MARGIN_X + MARK_RADIUS - initials.width / 2,
      y + MARK_RADIUS + SIZE.initials * 0.36,
    );
  }
  doc.endMarkedContent();
  const markBottom = y + 2 * MARK_RADIUS;
  drawBlock(
    block("H1", heading(rule.title), SIZE.name, mm(1.5), headerWidth),
    headerX,
    headerWidth,
  );
  if (rule.summary.length > 0) {
    drawBlock(
      block("P", plain(rule.summary), SIZE.summary, 0, headerWidth),
      headerX,
      headerWidth,
    );
  }
  y = (pageNumber === 1 ? Math.max(y, markBottom) : y) + mm(4);

  if (rule.agreement) {
    const blocks = [
      block("H2", heading(exportCopy.agreementHeading), SIZE.part, mm(1.5)),
      ...agreement.map((text) => block("P", plain(text), SIZE.body, mm(1.5))),
    ];
    keepTogether(openingHeight(blocks));
    blocks.forEach((item) => drawBlock(item));
    y += mm(2);
  }

  for (const section of rule.sections) {
    const title = block("H2", heading(section.title), SIZE.part, mm(2));
    const cards = section.cards.map((card) => [
      block("H3", heading(card.title), SIZE.card, mm(0.8)),
      ...cardSpans(card).map((spans) => block("P", spans, SIZE.body, mm(1.5))),
    ]);
    const ruleGap = mm(3);
    const opening = ruleGap + blocksHeight([title]);
    const firstCard = openingHeight(cards[0]);
    keepTogether(
      opening + firstCard <= CONTENT_H
        ? opening + firstCard
        : opening + blocksHeight(cards[0].slice(0, 1)) + mm(12),
    );
    doc.markContent("Artifact", { type: "Layout" });
    doc
      .lineWidth(mm(0.25))
      .moveTo(MARGIN_X, y)
      .lineTo(PAGE_W - MARGIN_X, y)
      .stroke();
    doc.endMarkedContent();
    y += ruleGap;
    drawBlock(title);
    const bookmark = doc.outline.addItem(section.title, { expanded: true });
    section.cards.forEach((card, index) => {
      keepTogether(openingHeight(cards[index]));
      const [name, ...lines] = cards[index];
      drawBlock(name);
      bookmark.addItem(card.title);
      lines.forEach((line) => drawBlock(line));
      y += mm(1.5);
    });
    y += mm(1.5);
  }

  const closing = block("P", takeaway, SIZE.small, 0);
  y += mm(2);
  keepTogether(blocksHeight([closing]));
  drawBlock(closing);

  root.end();
  return finishedBytes(doc);
}
