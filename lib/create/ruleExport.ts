import exportCopy from "../../messages/en/create/export.json";
import {
  COMMUNITY_MARK_LETTER_SIZE,
  COMMUNITY_MARK_SIZE,
} from "./communityMark";
import type { StoredLastPublishedRule } from "./lastPublishedRule";
import { ruleSurfaceRgb } from "./previewSurfaceColor";
import {
  RULE_MD_FILENAME,
  RULE_TEXT,
  agreementWords,
  buildRuleExportDocument,
  exportPdfFilename,
  exportZineFilename,
  yamlQuote,
  type RuleExportDocument,
  type RuleExportLine,
  type RuleExportSource,
} from "./ruleExportModel";
import type { PdfFontLoader } from "./ruleExportPdfText";

export {
  buildPublicRuleUrl,
  buildShareRuleUrl,
  formatShareUrlDisplay,
  shareCopyUrl,
} from "../sharePaths";
export {
  RULE_MD_FILENAME,
  exportPdfFilename,
  exportZineFilename,
  type RuleExportSource,
} from "./ruleExportModel";

export type RuleExportFormat = "pdf" | "zine" | "markdown" | "print";

function lineMarkdown(line: RuleExportLine): string {
  // Two spaces keep the writer's own line break; Markdown joins the lines without them.
  const body = line.body.replace(/\s*\n/g, "  \n");
  return line.lead ? `**${line.lead}** ${body}`.trimEnd() : body;
}

export function ruleExportDocumentToMarkdown(doc: RuleExportDocument): string {
  const front: string[] = ["---", `title: ${yamlQuote(doc.title)}`];
  if (doc.summary.length > 0) {
    front.push(`summary: ${yamlQuote(doc.summary)}`);
  }
  if (doc.finishedOn) {
    front.push(`finished: ${doc.finishedOn}`);
  }
  if (doc.agreement) {
    front.push(`agreement: ${yamlQuote(agreementWords(doc.agreement))}`);
    if (doc.agreement.recorded && doc.agreement.how) {
      front.push(`agreedHow: ${yamlQuote(doc.agreement.how)}`);
    }
  }
  front.push("---", "", `# ${doc.title}`, "");
  if (doc.summary.length > 0) {
    front.push(doc.summary, "");
  }
  if (doc.agreement) {
    front.push(`## ${exportCopy.agreementHeading}`, "");
    front.push(agreementWords(doc.agreement), "");
    if (doc.agreement.recorded && doc.agreement.how) {
      front.push(doc.agreement.how, "");
    }
  }
  for (const section of doc.sections) {
    front.push(`## ${section.title}`, "");
    for (const card of section.cards) {
      front.push(`### ${card.title}`, "");
      for (const line of card.lines) {
        front.push(lineMarkdown(line), "");
      }
    }
  }
  front.push(`${doc.takeaway} [${doc.takeawayLink}](${doc.takeawayUrl})`, "");
  return `${front.join("\n").trimEnd()}\n`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lineHtml(line: RuleExportLine): string {
  if (line.lead) {
    return `<p dir="auto"><span class="lead">${escapeHtml(line.lead)}</span> ${escapeHtml(line.body)}</p>`;
  }
  return `<p dir="auto">${escapeHtml(line.body)}</p>`;
}

/**
 * @param origin Address the page's fonts and logo are read from.
 * @param marginBoxes Whether the browser prints text in the page margins. One
 * that cannot gets the credit once, after the Rule, and no page numbers.
 */
export function ruleExportDocumentToPrintHtml(
  doc: RuleExportDocument,
  origin: string,
  marginBoxes: boolean,
): string {
  // The mark waits, hidden, behind a logo that may not load.
  const logo = doc.photoUrl
    ? `<img class="photo" src="${escapeHtml(doc.photoUrl)}" alt="" onerror="this.remove()" />`
    : "";
  const photo = `${logo}<svg class="mark" viewBox="0 0 ${COMMUNITY_MARK_SIZE} ${COMMUNITY_MARK_SIZE}" aria-hidden="true"><path d="${doc.mark.shape}"/><text x="${COMMUNITY_MARK_SIZE / 2}" y="${doc.mark.baseline}">${escapeHtml(doc.mark.letter)}</text></svg>`;
  const summary =
    doc.summary.length > 0
      ? `<p class="summary" dir="auto">${escapeHtml(doc.summary)}</p>`
      : "";
  let agreementHtml = "";
  if (doc.agreement) {
    const how =
      doc.agreement.recorded && doc.agreement.how
        ? `<p dir="auto">${escapeHtml(doc.agreement.how)}</p>`
        : "";
    agreementHtml = `<section class="agreement"><h2>${escapeHtml(exportCopy.agreementHeading)}</h2><p>${escapeHtml(agreementWords(doc.agreement))}</p>${how}</section>`;
  }
  const sections = doc.sections
    .map((section) => {
      const cards = section.cards
        .map(
          (card) =>
            `<article class="card"><h3 dir="auto">${escapeHtml(card.title)}</h3>${card.lines
              .map(lineHtml)
              .join("")}</article>`,
        )
        .join("");
      return `<section><h2>${escapeHtml(section.title)}</h2>${cards}</section>`;
    })
    .join("");
  const fontFace = (family: string, weight: number, file: string): string =>
    `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url("${origin}/fonts/pdf/${file}.woff") format("woff"); }`;
  const footerText =
    "font: 400 12px Inter, system-ui, sans-serif; color: #464646;";
  const styles = `
${fontFace("Inter", 400, "Inter-400")}
${fontFace("Inter", 500, "Inter-500")}
${fontFace("Inter", 700, "Inter-700")}
${fontFace("Bricolage Grotesque", 700, "Bricolage-700")}
@page { size: letter; margin: 12.7mm 16.9mm 64px;
@bottom-left { content: ${JSON.stringify(doc.credit)}; ${footerText} }
@bottom-right { content: counter(page); ${footerText} } }
html, body { margin: 0; padding: 0; background: #fff; color: #141414; }
body { font-family: Inter, system-ui, sans-serif; font-size: 12pt; line-height: 1.35; }
h1, h2, h3 { font-family: "Bricolage Grotesque", Inter, system-ui, sans-serif; font-weight: 700; margin: 0; }
.header { display: flex; gap: 24px; align-items: center; padding-bottom: 12px; }
.photo, .mark { width: 72px; height: 72px; flex-shrink: 0; }
.photo { box-sizing: border-box; border: 2px solid #141414; border-radius: 9999px; object-fit: cover; }
.photo + .mark { display: none; }
.mark { fill: #000; print-color-adjust: exact; }
.mark text { fill: #fff; font: 700 ${COMMUNITY_MARK_LETTER_SIZE}px Inter, system-ui, sans-serif; text-anchor: middle; }
.group { min-width: 0; flex: 1; }
h1 { font-size: 32px; line-height: 40px; }
.summary { font-size: ${RULE_TEXT.summary.size}px; line-height: 24px; max-width: ${RULE_TEXT.summary.measure}px; margin: 8px 0 0; font-weight: 400; }
section { border-top: 1px solid #141414; padding-top: 16px; margin-top: 20px; }
h2 { font-size: 24px; line-height: 32px; margin-bottom: 12px; }
h2, h3, h2 + p:not(:last-child), h3 + p:not(:last-child) { break-after: avoid; }
.card { margin: 0 0 12px; }
h3 { font-size: 16px; line-height: 22px; margin-bottom: 8px; }
p { margin: 0 0 8px; font-size: ${RULE_TEXT.body.size}px; line-height: 20px; max-width: ${RULE_TEXT.body.measure}px; orphans: 2; widows: 2; white-space: pre-line; overflow-wrap: anywhere; }
p:dir(rtl) { margin-left: auto; }
h1, h2, h3 { overflow-wrap: anywhere; }
.lead { font-weight: 500; }
.takeaway { margin-top: 24px; font-size: ${RULE_TEXT.small.size}px; max-width: ${RULE_TEXT.small.measure}px; }
.takeaway a { color: #141414; white-space: nowrap; }
.footer { color: #464646; font-size: 12px; margin-top: 24px; }
`.replace(/\n/g, "");

  const footer = marginBoxes
    ? ""
    : `<div class="footer">${escapeHtml(doc.credit)}</div>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><base href="${escapeHtml(origin)}/"/><title>${escapeHtml(doc.title)}</title><style>${styles}</style></head><body><header class="header">${photo}<div class="group"><h1 dir="auto">${escapeHtml(doc.title)}</h1>${summary}</div></header>${agreementHtml}${sections}<p class="takeaway">${escapeHtml(doc.takeaway)} <a href="${escapeHtml(doc.takeawayUrl)}">${escapeHtml(doc.takeawayLink)}</a></p>${footer}</body></html>`;
}

export function exportStoredRuleAsMarkdown(
  rule: RuleExportSource,
  origin: string,
): string {
  return ruleExportDocumentToMarkdown(buildRuleExportDocument(rule, origin));
}

export function buildPrintableRuleHtmlDocument(
  rule: RuleExportSource,
  origin: string,
  marginBoxes = false,
): string {
  return ruleExportDocumentToPrintHtml(
    buildRuleExportDocument(rule, origin),
    origin,
    marginBoxes,
  );
}

async function fetchPdfFont(file: string): Promise<Uint8Array> {
  const response = await fetch(`/fonts/pdf/${file}.woff`);
  if (!response.ok) throw new Error(`PDF font ${file} is unavailable`);
  return new Uint8Array(await response.arrayBuffer());
}

/** Three times its size on the page, so it prints sharp. */
export const PDF_LOGO_PIXELS = 288;

/** Three times its size on the zine's cover. */
const ZINE_PICTURE_PIXELS = 1248;

/** The logo cropped to a square JPEG: a PDF takes no WebP or GIF. */
async function fetchSquareJpeg(
  url: string,
  pixels: number,
  background: string,
  blend: GlobalCompositeOperation = "source-over",
): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The logo is unavailable");
  const image = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = pixels;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The logo cannot be drawn");
  context.fillStyle = background;
  context.fillRect(0, 0, pixels, pixels);
  context.globalCompositeOperation = blend;
  context.imageSmoothingQuality = "high";
  const scale = pixels / Math.min(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(
    image,
    (pixels - width) / 2,
    (pixels - height) / 2,
    width,
    height,
  );
  const jpeg = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.92),
  );
  if (!jpeg) throw new Error("The logo cannot be drawn");
  return new Uint8Array(await jpeg.arrayBuffer());
}

const fetchPdfLogo = (url: string): Promise<Uint8Array> =>
  fetchSquareJpeg(url, PDF_LOGO_PIXELS, "#fff");

/** The cover has the color already, so the picture brings only light and dark. */
const fetchZinePicture = (
  url: string,
  color: [number, number, number],
): Promise<Uint8Array> =>
  fetchSquareJpeg(
    url,
    ZINE_PICTURE_PIXELS,
    `rgb(${color.join(", ")})`,
    "luminosity",
  );

/**
 * @param loadFont A server has no page address to fetch from and passes its own.
 * @param loadLogo Gives a square JPEG. The mark is drawn when it gives null or fails.
 */
export async function buildStoredRulePdfBytes(
  rule: RuleExportSource,
  origin: string,
  loadFont: PdfFontLoader = fetchPdfFont,
  loadLogo: (_url: string) => Promise<Uint8Array | null> = fetchPdfLogo,
): Promise<Uint8Array> {
  const { ruleExportDocumentToPdfBytes } = await import("./ruleExportPdf");
  const document = buildRuleExportDocument(rule, origin);
  const logo = document.photoUrl
    ? await loadLogo(document.photoUrl).catch(() => null)
    : null;
  return ruleExportDocumentToPdfBytes(document, loadFont, logo);
}

async function buildStoredRuleZineBytes(
  rule: RuleExportSource,
  origin: string,
): Promise<Uint8Array> {
  const { ruleExportDocumentToZineBytes } = await import("./ruleZinePdf");
  const document = buildRuleExportDocument(rule, origin);
  const color = ruleSurfaceRgb(rule.document.surfaceColor);
  const picture = document.photoUrl
    ? await fetchZinePicture(document.photoUrl, color).catch(() => null)
    : null;
  return ruleExportDocumentToZineBytes(document, fetchPdfFont, {
    color,
    picture,
  });
}

/** Safe filename fragment from rule title, with stable fallback. */
export function exportFilenameBase(rule: StoredLastPublishedRule): string {
  const fromTitle = rule.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return fromTitle.length > 0 ? fromTitle : `rule-${rule.id.slice(0, 8)}`;
}

export function downloadBlob(filename: string, blob: Blob): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTextFile(
  filename: string,
  contents: string,
  mime: string,
): void {
  downloadBlob(filename, new Blob([contents], { type: mime }));
}

export async function downloadStoredRuleAsPdf(
  rule: RuleExportSource,
  origin: string,
): Promise<void> {
  const bytes = await buildStoredRulePdfBytes(rule, origin);
  downloadBlob(
    exportPdfFilename(rule.title),
    new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
  );
}

export async function downloadStoredRuleAsZine(
  rule: RuleExportSource,
  origin: string,
): Promise<void> {
  const bytes = await buildStoredRuleZineBytes(rule, origin);
  downloadBlob(
    exportZineFilename(rule.title),
    new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
  );
}

export function downloadStoredRuleAsMarkdown(
  rule: RuleExportSource,
  origin: string,
): void {
  downloadTextFile(
    RULE_MD_FILENAME,
    exportStoredRuleAsMarkdown(rule, origin),
    "text/markdown;charset=utf-8",
  );
}

/**
 * Printing before the fonts and the logo arrive prints the page without them.
 * Fonts are asked for once the page is measured, not when it is written.
 */
const PRINT_WHEN_LOADED = `<script>addEventListener("load", () => { document.body.getBoundingClientRect(); document.fonts.ready.then(() => print()); });</script>`;

export function printStoredRule(
  rule: RuleExportSource,
  origin: string,
): boolean {
  if (typeof window === "undefined") return false;
  const html = buildPrintableRuleHtmlDocument(
    rule,
    origin,
    "CSSMarginRule" in window,
  );
  // A page written into an empty tab has no address of its own, so Firefox
  // counts our fonts and the logo as another site's and blocks them.
  const url = URL.createObjectURL(
    new Blob([html, PRINT_WHEN_LOADED], { type: "text/html;charset=utf-8" }),
  );
  return window.open(url, "_blank") !== null;
}
