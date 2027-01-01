import PDFDocument from "pdfkit";

import exportCopy from "../../messages/en/create/export.json";
import {
  COMMUNITY_MARK_LETTER_SIZE,
  COMMUNITY_MARK_SIZE,
} from "./communityMark";
import { emptyRuleAgreement } from "../ruleAgreement";
import type { RuleExportDocument } from "./ruleExportModel";
import {
  agreementLines,
  cardSpans,
  collectBytes,
  linesHeight,
  linesThatFit,
  openingHeight,
  plain,
  type PdfBlock,
} from "./ruleExportPdf";
import {
  createPdfTypesetter,
  type PdfFontLoader,
  type PdfSpan,
  type PdfTextLine,
  type PdfTextStyle,
} from "./ruleExportPdfText";

/** Every length is in CSS pixels, 96 to the inch. Drawing turns them into points. */
const POINTS_PER_PIXEL = 0.75;

/** Half a US Letter sheet. */
const PAGE_W = 528;
const PAGE_H = 816;
const FOLD_MARGIN = 56;
const OUTER_MARGIN = 48;
const COLUMN_W = PAGE_W - FOLD_MARGIN - OUTER_MARGIN;
const TOP = 48;
const BOTTOM = 748;
const FOOTER_TOP = 764;

/** Home printers cannot print to the edge of the paper. */
const PANEL = { x: 24, y: 24, width: 480, height: 768, radius: 24 } as const;
const COVER_X = 56;
const COVER_TOP = 56;
const COVER_W = 416;
const COVER_BOTTOM = 760;
const PICTURE_GAP = 24;
const SMALLEST_PICTURE = 96;

const CONTENTS_INDENT = 40;
const WRITING_RULES = [660, 700, 740] as const;
const WRITING_TOP = 548;
const NOTES_FIRST_RULE = 140;
const NOTES_RULES = 19;
const NOTES_STEP = 32;

const INK = "#000000";
const GRAY = "#464646";
const NOTES_INK = "#a4a4a4";

/** The mark in `public/assets/logos/community-rule.svg`, 28 wide. */
const LOGO_ARROW =
  "M27.5948 13.9998L0.549194 0.477051L7.31736 13.9998L0.549194 27.5226L27.5948 13.9998ZM14.0855 11.1905C14.6377 11.1938 15.1766 11.3603 15.6343 11.6689C16.092 11.9776 16.4481 12.4146 16.6577 12.925C16.8673 13.4353 16.9211 13.9962 16.8123 14.5371C16.7036 15.0779 16.437 15.5746 16.0463 15.9644C15.6556 16.3543 15.1582 16.6199 14.6166 16.728C14.0751 16.836 13.5137 16.7816 13.0031 16.5715C12.4924 16.3615 12.0554 16.0053 11.747 15.5477C11.4386 15.09 11.2726 14.5515 11.27 13.9998C11.2682 13.6301 11.3398 13.2637 11.4807 12.9218C11.6216 12.58 11.829 12.2694 12.0908 12.0081C12.3527 11.7468 12.6638 11.54 13.0062 11.3997C13.3486 11.2594 13.7154 11.1882 14.0855 11.1905Z";

type TextSize = { style: PdfTextStyle; size: number; lineHeight: number };

const TEXT = {
  section: { style: "heading", size: 32, lineHeight: 40 },
  card: { style: "heading", size: 20, lineHeight: 28 },
  lead: { style: "regular", size: 18, lineHeight: 24 },
  body: { style: "regular", size: 14, lineHeight: 20 },
  label: { style: "strong", size: 14, lineHeight: 20 },
  small: { style: "regular", size: 12, lineHeight: 16 },
  wordmark: { style: "title", size: 21.97, lineHeight: 27 },
} as const satisfies Record<string, TextSize>;

const COVER_NAME: readonly TextSize[] = [
  { style: "title", size: 52, lineHeight: 56 },
  { style: "title", size: 44, lineHeight: 48 },
  { style: "heading", size: 36, lineHeight: 44 },
];
/** A name with more lines than this takes the next smaller size. */
const COVER_NAME_LINES = 3;

const GAP = {
  afterSection: 20,
  afterCard: 6,
  afterParagraph: 8,
  betweenCards: 28,
} as const;

/** `x` starts at the column's left edge. */
type PlacedText = {
  line: PdfTextLine;
  x: number;
  y: number;
  width: number;
  color: string;
};

/** One zine page, laid out before anyone knows where on the paper it goes. */
type ZinePage = {
  texts: PlacedText[];
  rules: { y: number; color: string }[];
};

/**
 * The two zine pages on each side of each sheet, left one first, for a stack
 * folded in half. `pages` is a multiple of 4.
 */
export function zineSheetSides(pages: number): [number, number][] {
  const sides: [number, number][] = [];
  for (let first = 1; first < pages / 2; first += 2) {
    const last = pages + 1 - first;
    sides.push([last, first], [first + 1, last - 1]);
  }
  return sides;
}

export type RuleZineOptions = {
  /** The Rule's saved color. */
  color: [number, number, number];
  /** A square JPEG in that color. The community's mark stands in for it. */
  picture?: Uint8Array | null;
  madeOn?: Date;
};

export async function ruleExportDocumentToZineBytes(
  rule: RuleExportDocument,
  loadFont: PdfFontLoader,
  { color, picture = null, madeOn = new Date() }: RuleZineOptions,
): Promise<Uint8Array> {
  const doc = new PDFDocument({
    size: [2 * PAGE_W * POINTS_PER_PIXEL, PAGE_H * POINTS_PER_PIXEL],
    // The browser build has no Helvetica, pdfkit's own default, and stops without it.
    font: "",
    margin: 0,
    autoFirstPage: false,
    pdfVersion: "1.7",
    lang: "en",
    displayTitle: true,
    info: { Title: rule.title, Creator: "CommunityRule" },
  });
  const finish = collectBytes(doc);
  // pdfkit has no option for these. It writes a plain string as a PDF name.
  Object.assign(
    (
      doc as unknown as {
        _root: { data: { ViewerPreferences: { data: object } } };
      }
    )._root.data.ViewerPreferences.data,
    { Duplex: "DuplexFlipShortEdge", PrintScaling: "None" },
  );

  const type = createPdfTypesetter(doc, loadFont);
  const agreement = rule.agreement ?? emptyRuleAgreement();
  const [agreedLine, ...agreedHow] = agreementLines(agreement);
  const madeOnText = exportCopy.zineMadeOn.replace("{date}", () =>
    madeOn.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );
  const takeaway: PdfSpan[] = [
    ...plain(`${rule.takeaway} `),
    { text: rule.takeawayLink, style: "regular", href: rule.takeawayUrl },
    // Nobody can press a link on paper.
    ...plain(` ${exportCopy.zineAskOrganizer}`),
  ];
  const markLetter: PdfSpan[] = [{ text: rule.mark.letter, style: "mark" }];
  const cardNames = rule.sections.map((section) =>
    section.cards
      .map((card) => card.title)
      .filter((title) => title.length > 0)
      .join(", "),
  );

  await type.prepare([
    ...COVER_NAME.map(({ style }) => ({ text: rule.title, style })),
    ...(picture ? [] : markLetter),
    ...plain(
      [
        `${rule.title}… 0123456789`,
        rule.summary,
        rule.credit,
        exportCopy.zineCover,
        exportCopy.zineWriteAgreement,
        madeOnText,
        ...agreedHow,
        ...cardNames,
      ].join(" "),
    ),
    ...[
      agreedLine,
      exportCopy.zineAgreedDate,
      exportCopy.zineAgreedHow,
      ...rule.sections.map((section) => section.title),
    ].map((text): PdfSpan => ({ text, style: "strong" })),
    ...[
      exportCopy.zineContents,
      exportCopy.zineWhenWeAgreed,
      exportCopy.zineNotes,
      ...rule.sections.flatMap((section) => [
        section.title,
        ...section.cards.map((card) => card.title),
      ]),
    ].map((text): PdfSpan => ({ text, style: "heading" })),
    { text: exportCopy.zineWordmark, style: "title" },
    ...rule.sections.flatMap((section) =>
      section.cards.flatMap((card) => cardSpans(card).flat()),
    ),
    ...takeaway,
  ]);

  const layout = (
    spans: PdfSpan[],
    { size, lineHeight }: TextSize,
    width = COLUMN_W,
  ): Promise<PdfTextLine[]> => type.layout(spans, size, width, lineHeight);
  const layoutText = (
    text: string,
    at: TextSize,
    width?: number,
  ): Promise<PdfTextLine[]> => layout([{ text, style: at.style }], at, width);

  /** Fills page after page from the top. */
  function startPages() {
    const pages: ZinePage[] = [];
    let page: ZinePage;
    let y: number;
    const addPage = (): void => {
      page = { texts: [], rules: [] };
      pages.push(page);
      y = TOP;
    };
    addPage();
    return {
      pages,
      keepTogether(height: number): void {
        if (y + height > BOTTOM && y > TOP) addPage();
      },
      space(height: number): void {
        y += height;
      },
      add(
        { lines, gapAfter }: PdfBlock,
        { x = 0, color: ink = INK }: { x?: number; color?: string } = {},
      ): void {
        let rest = lines;
        while (rest.length > 0) {
          const fits = linesThatFit(rest, BOTTOM - y);
          for (const line of rest.slice(0, fits)) {
            page.texts.push({ line, x, y, width: COLUMN_W - x, color: ink });
            y += line.height;
          }
          rest = rest.slice(fits);
          if (rest.length > 0) addPage();
        }
        y += gapAfter;
      },
      /** Stands at the foot of the page, wherever the text above it ends. */
      async addWritingLines(): Promise<void> {
        if (y > WRITING_TOP) addPage();
        y = WRITING_TOP;
        for (const [text, at, gapAfter] of [
          [exportCopy.zineWhenWeAgreed, TEXT.card, 4],
          [exportCopy.zineWriteAgreement, TEXT.body, 0],
        ] as const) {
          this.add({ lines: await layoutText(text, at), gapAfter });
        }
        for (const [index, ruleY] of WRITING_RULES.entries()) {
          page.rules.push({ y: ruleY, color: INK });
          const label = [exportCopy.zineAgreedDate, exportCopy.zineAgreedHow][
            index
          ];
          if (!label) continue;
          y = ruleY - TEXT.label.lineHeight - 3;
          this.add({ lines: await layoutText(label, TEXT.label), gapAfter: 0 });
        }
      },
    };
  }

  async function insideCover(
    sectionPages: readonly number[],
  ): Promise<ZinePage[]> {
    const flow = startPages();
    if (rule.summary.length > 0) {
      flow.add({
        lines: await layoutText(rule.summary, TEXT.lead),
        gapAfter: 12,
      });
    }
    flow.add({
      lines: await layoutText(agreedLine, TEXT.label),
      gapAfter: agreedHow.length > 0 ? GAP.afterParagraph : 0,
    });
    for (const how of agreedHow) {
      flow.add({ lines: await layoutText(how, TEXT.body), gapAfter: 0 });
    }
    flow.space(40);

    const rowWidth = COLUMN_W - CONTENTS_INDENT;
    const rows: { name: PdfBlock; cards: PdfBlock }[] = [];
    for (const [index, section] of rule.sections.entries()) {
      rows.push({
        name: {
          lines: await layoutText(section.title, TEXT.label, rowWidth),
          gapAfter: 0,
        },
        cards: {
          lines: await layoutText(cardNames[index], TEXT.body, rowWidth),
          gapAfter: 10,
        },
      });
    }
    const heading: PdfBlock = {
      lines: await layoutText(exportCopy.zineContents, TEXT.card),
      gapAfter: 8,
    };
    if (rows.length > 0) {
      flow.keepTogether(
        openingHeight([heading]) + openingHeight([rows[0].name, rows[0].cards]),
      );
      flow.add(heading);
    }
    for (const [index, { name, cards }] of rows.entries()) {
      flow.keepTogether(openingHeight([name, cards]));
      const number = await layoutText(
        String(sectionPages[index] ?? 0),
        TEXT.label,
      );
      flow.add({ lines: number, gapAfter: -linesHeight(number) });
      flow.add(name, { x: CONTENTS_INDENT });
      flow.add(cards, { x: CONTENTS_INDENT, color: GRAY });
    }
    if (!agreement.recorded) await flow.addWritingLines();
    return flow.pages;
  }

  async function sectionPages(
    section: RuleExportDocument["sections"][number],
  ): Promise<ZinePage[]> {
    const flow = startPages();
    flow.add({
      lines: await layoutText(section.title, TEXT.section),
      gapAfter: GAP.afterSection,
    });
    for (const card of section.cards) {
      const blocks: PdfBlock[] = [
        {
          lines: await layoutText(card.title, TEXT.card),
          gapAfter: GAP.afterCard,
        },
      ];
      for (const spans of cardSpans(card)) {
        blocks.push({
          lines: await layout(spans, TEXT.body),
          gapAfter: GAP.afterParagraph,
        });
      }
      flow.keepTogether(openingHeight(blocks));
      blocks.forEach((block) => flow.add(block));
      flow.space(GAP.betweenCards - GAP.afterParagraph);
    }
    return flow.pages;
  }

  async function notesPages(count: number): Promise<ZinePage[]> {
    const title = await layoutText(exportCopy.zineNotes, TEXT.section);
    return Array.from({ length: count }, (_, index) => ({
      texts:
        index === 0
          ? title.map((line) => ({
              line,
              x: 0,
              y: TOP,
              width: COLUMN_W,
              color: INK,
            }))
          : [],
      rules: Array.from({ length: NOTES_RULES }, (__, step) => ({
        y: NOTES_FIRST_RULE + step * NOTES_STEP,
        color: NOTES_INK,
      })),
    }));
  }

  const sections: ZinePage[][] = [];
  for (const section of rule.sections) {
    sections.push(await sectionPages(section));
  }
  // The numbers in the list of sections change nothing about its height.
  let next = 2 + (await insideCover([])).length;
  const firstPages = sections.map((pages) => {
    const first = next;
    next += pages.length;
    return first;
  });
  const written = [...(await insideCover(firstPages)), ...sections.flat()];
  const spare = (4 - ((written.length + 2) % 4)) % 4;
  const inner = [...written, ...(await notesPages(spare))];
  const pageCount = inner.length + 2;

  function drawLine(
    line: PdfTextLine,
    x: number,
    y: number,
    width: number,
    ink: string | [number, number, number],
  ): void {
    // Letters with no bold font of their own are thickened with a stroke.
    doc.fillColor(ink).strokeColor(ink);
    let at = line.rightToLeft ? x + width - line.width : x;
    for (const atom of line.atoms) {
      const end = type.drawAtom(atom, at, y + line.ascent, line.size);
      if (atom.href) doc.link(at, y, end - at, line.height, atom.href);
      at = end;
    }
  }

  function drawLines(
    lines: readonly PdfTextLine[],
    x: number,
    top: number,
    width = COLUMN_W,
    ink = INK,
  ): number {
    let y = top;
    for (const line of lines) {
      drawLine(line, x, y, width, ink);
      y += line.height;
    }
    return y;
  }

  /** The largest size the whole name fits in without breaking a word. */
  async function coverName(room: number): Promise<PdfTextLine[]> {
    const words = rule.title.split(/\s+/);
    const isRoomy = async (at: TextSize): Promise<boolean> => {
      for (const word of words) {
        if ((await layoutText(word, at, COVER_W)).length > 1) return false;
      }
      const whole = await layoutText(rule.title, at, COVER_W);
      return whole.length <= COVER_NAME_LINES;
    };
    let chosen = COVER_NAME[COVER_NAME.length - 1];
    for (const at of COVER_NAME) {
      if (!(await isRoomy(at))) continue;
      chosen = at;
      break;
    }
    let { style, size, lineHeight } = chosen;
    let lines = await layoutText(
      rule.title,
      { style, size, lineHeight },
      COVER_W,
    );
    while (linesHeight(lines) > room) {
      size *= 0.9;
      lineHeight *= 0.9;
      lines = await layoutText(
        rule.title,
        { style, size, lineHeight },
        COVER_W,
      );
    }
    return lines;
  }

  async function drawCover(): Promise<void> {
    doc
      .roundedRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, PANEL.radius)
      .fill(color);
    const underName = 12 + TEXT.lead.lineHeight;
    let y = drawLines(
      await coverName(COVER_BOTTOM - COVER_TOP - underName),
      COVER_X,
      COVER_TOP,
      COVER_W,
    );
    y = drawLines(
      await layoutText(exportCopy.zineCover, TEXT.lead),
      COVER_X,
      y + 12,
      COVER_W,
    );
    const size = Math.min(COVER_W, COVER_BOTTOM - y - PICTURE_GAP);
    if (size < SMALLEST_PICTURE) return;
    const pictureX = COVER_X + (COVER_W - size) / 2;
    const pictureY = COVER_BOTTOM - size;
    if (picture) {
      doc.image(new Uint8Array(picture).buffer, pictureX, pictureY, {
        width: size,
        height: size,
      });
      return;
    }
    const scale = size / COMMUNITY_MARK_SIZE;
    doc
      .save()
      .translate(pictureX, pictureY)
      .scale(scale)
      .path(rule.mark.shape)
      .fill(INK)
      .restore();
    const [letter] = await type.layout(
      markLetter,
      COMMUNITY_MARK_LETTER_SIZE * scale,
      size,
    );
    // A box in place of a letter no font has would say nothing here.
    if (!letter || letter.missing) return;
    drawLine(
      letter,
      pictureX + (size - letter.width) / 2,
      pictureY + rule.mark.baseline * scale - letter.ascent,
      letter.width,
      color,
    );
  }

  async function drawBackCover(x: number): Promise<void> {
    const credit = await layoutText(rule.credit, TEXT.small);
    const made = await layoutText(madeOnText, TEXT.body);
    const asked = await layout(takeaway, TEXT.lead);
    const [wordmark] = await layoutText(exportCopy.zineWordmark, TEXT.wordmark);

    let y = FOOTER_TOP + TEXT.small.lineHeight - linesHeight(credit);
    drawLines(credit, x, y, COLUMN_W, GRAY);
    y -= 22.5 + wordmark.height;
    drawLine(wordmark, x, y, wordmark.width, INK);
    doc
      .save()
      .translate(x + wordmark.width + 6, y)
      .scale(27 / 28)
      .path(LOGO_ARROW)
      .fill(INK)
      .restore();
    y -= 22.5 + linesHeight(made);
    drawLines(made, x, y);
    drawLines(asked, x, y - 16 - linesHeight(asked));
  }

  const footerRoom = COLUMN_W - 64;
  const footerNames = await layoutText(rule.title, TEXT.small, footerRoom);
  const [footerName] =
    footerNames.length > 1
      ? await layoutText(`${footerNames[0].text}…`, TEXT.small, footerRoom + 16)
      : footerNames;

  /** The number stands at the outer edge and the name at the fold. */
  async function drawFooter(pageNumber: number, x: number): Promise<void> {
    const [number] = await layoutText(String(pageNumber), TEXT.small);
    const outerIsLeft = pageNumber % 2 === 0;
    const place = (line: PdfTextLine, left: boolean): void =>
      drawLine(
        line,
        left ? x : x + COLUMN_W - line.width,
        FOOTER_TOP,
        line.width,
        GRAY,
      );
    place(number, outerIsLeft);
    place(footerName, !outerIsLeft);
  }

  async function drawPage(pageNumber: number): Promise<void> {
    if (pageNumber === 1) return drawCover();
    const x = pageNumber % 2 === 0 ? OUTER_MARGIN : FOLD_MARGIN;
    if (pageNumber === pageCount) return drawBackCover(x);
    const { texts, rules } = inner[pageNumber - 2];
    for (const { y, color: ink } of rules) {
      doc
        .lineWidth(1)
        .moveTo(x, y)
        .lineTo(x + COLUMN_W, y)
        .stroke(ink);
    }
    for (const text of texts) {
      drawLine(text.line, x + text.x, text.y, text.width, text.color);
    }
    await drawFooter(pageNumber, x);
  }

  for (const side of zineSheetSides(pageCount)) {
    doc.addPage();
    for (const [index, pageNumber] of side.entries()) {
      await type.letOthersIn();
      doc
        .save()
        .scale(POINTS_PER_PIXEL)
        .translate(index * PAGE_W, 0);
      await drawPage(pageNumber);
      doc.restore();
    }
  }
  return finish();
}
