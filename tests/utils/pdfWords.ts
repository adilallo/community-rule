import { inflateSync } from "node:zlib";

const ESCAPED: Record<string, string> = {
  n: "\n",
  r: "\r",
  t: "\t",
  b: "\b",
  f: "\f",
};

/** A PDF text string: UTF-16 after a mark, otherwise one byte a letter. */
function textString(written: string): string {
  const bytes = Buffer.from(
    written.replace(/\\([^])/g, (_, letter) => ESCAPED[letter] ?? letter),
    "latin1",
  );
  return bytes[0] === 0xfe && bytes[1] === 0xff
    ? Buffer.from(bytes.subarray(2)).swap16().toString("utf16le")
    : bytes.toString("latin1");
}

/** From the number of a drawn shape to its letters, out of the font's own table. */
function letterTable(cmap: string): Map<string, string> {
  const letters = new Map<string, string>();
  for (const [, first, list] of cmap.matchAll(
    /<([\da-f]{4})> <[\da-f]{4}> \[([^\]]*)\]/gi,
  )) {
    [...list.matchAll(/<([^>]*)>/g)].forEach(([, hex], index) => {
      const shape = (parseInt(first, 16) + index).toString(16).padStart(4, "0");
      letters.set(
        shape,
        Buffer.from(hex.replace(/\s/g, ""), "hex").swap16().toString("utf16le"),
      );
    });
  }
  return letters;
}

/**
 * The words on each page of a PDF of ours, as a reader copies them, without
 * the footers. It knows only what pdfkit writes. A shape its font has no letter
 * for throws, so words cannot go missing unseen.
 */
export function pdfWords(pdf: Uint8Array): string[] {
  const raw = Buffer.from(pdf).toString("latin1");
  const objects = new Map(
    [...raw.matchAll(/(?:^|\n)(\d+) 0 obj\n([^]*?)\nendobj/g)].map(
      ([, id, body]) => [id, body] as const,
    ),
  );
  const streamOf = (id: string): string => {
    const [, stream] = objects.get(id)!.match(/stream\n([^]*)\nendstream/)!;
    return inflateSync(Buffer.from(stream, "latin1")).toString("latin1");
  };
  const fonts = new Map<string, Map<string, string>>();
  for (const [, name, id] of raw.matchAll(/\/(F\d+) (\d+) 0 R/g)) {
    const table = objects.get(id)?.match(/\/ToUnicode (\d+) 0 R/)?.[1];
    if (table && !fonts.has(name))
      fonts.set(name, letterTable(streamOf(table)));
  }

  const pageIds = [
    ...raw.match(/\/Kids \[([^\]]*)\]/)![1].matchAll(/(\d+) 0 R/g),
  ].map(([, id]) => id);
  return pageIds.map((pageId) => {
    const contents = objects.get(pageId)!.match(/\/Contents (\d+) 0 R/)![1];
    const lines: string[] = [];
    const open: { hidden: boolean }[] = [];
    let font = "";
    for (const [token, tag, properties = "", nextFont, shapes] of streamOf(
      contents,
    ).matchAll(
      /\/(\w+) (?:<<((?:\((?:\\[^]|[^\\()])*\)|[^()])*?)>> )?B[DM]C|\bEMC\b|\/(F\d+) [\d.]+ Tf|<([\da-f]+)>/g,
    )) {
      const hidden = open.some((mark) => mark.hidden);
      if (token === "EMC") open.pop();
      else if (nextFont) font = nextFont;
      else if (tag) {
        if (open.length === 0) lines.push("");
        const actual = properties.match(
          /\/ActualText \(((?:\\[^]|[^\\()])*)\)/,
        )?.[1];
        if (actual !== undefined && !hidden) {
          lines[lines.length - 1] += textString(actual);
        }
        open.push({ hidden: tag === "Artifact" || actual !== undefined });
      } else if (shapes && !hidden) {
        for (const shape of shapes.match(/.{4}/g)!) {
          const letters = fonts.get(font)?.get(shape);
          if (letters === undefined) throw new Error(`No letter for ${shape}`);
          lines[lines.length - 1] += letters;
        }
      }
    }
    return lines.filter(Boolean).join(" ");
  });
}
