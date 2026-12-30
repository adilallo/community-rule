/**
 * Gives a cut-down font another name. The licenses of the fonts below reserve
 * their names for unchanged files (SIL OFL 1.1, condition 3).
 *
 *   node scripts/rename-font.mjs zine-digits from-google.woff2 app/fonts/…/x.woff2
 *   node scripts/rename-font.mjs hangul Script.woff public/fonts/pdf/Hangul.woff
 *
 * Only the `name` table changes, and with it the checksum in a WOFF. Copyright,
 * trademark, maker, designer, version and license stay in it, as the license
 * asks.
 */
import { Buffer } from "node:buffer";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import {
  brotliCompressSync,
  brotliDecompressSync,
  constants,
  deflateSync,
  inflateSync,
} from "node:zlib";

/** Longest spelling first: the first match in a field is the one replaced. */
const FONTS = {
  "zine-digits": { name: "Zine Digits", was: ["Libre Baskerville"] },
  "zine-terminal": { name: "Zine Terminal", was: ["Share Tech Mono"] },
  "zine-press": {
    name: "Zine Press",
    was: [
      "IM FELL DW Pica Roman",
      "IM FELL DW Pica",
      "FELL DW Pica Roman",
      "FELL DW Pica",
    ],
  },
  "zine-press-heading": {
    name: "Zine Press Heading",
    was: [
      "IM FELL Double Pica Roman",
      "IM FELL Double Pica",
      "FELL Double Pica Roman",
    ],
  },
  "zine-press-title": {
    name: "Zine Press Title",
    was: [
      "IM FELL French Canon Roman",
      "IM FELL French Canon",
      "FELL French Canon Roman",
    ],
  },
  hangul: { name: "Rule Hangul", was: ["Nanum Gothic"] },
};

/** Copyright, version, trademark, maker, designer, description, addresses, license. */
const KEPT = new Set([0, 5, 7, 8, 9, 10, 11, 12, 13, 14]);

const HEADER = 48;
/** Places in the table list of the WOFF2 format, which has no tag for these. */
const KNOWN = { name: 5, glyf: 10, loca: 11 };

function readLength(bytes, at) {
  let value = 0;
  for (;;) {
    const byte = bytes[at++];
    value = value * 128 + (byte & 127);
    if (byte < 128) return [value, at];
  }
}

function writeLength(value) {
  const bytes = [value % 128];
  for (let rest = value >> 7; rest > 0; rest >>= 7) {
    bytes.unshift((rest % 128) | 128);
  }
  return Buffer.from(bytes);
}

function readFont(file) {
  if (file.readUInt32BE(28) || file.readUInt32BE(40)) {
    throw new Error("Holds a metadata or private block, which would be lost");
  }
  const tables = [];
  let at = HEADER;
  for (let i = file.readUInt16BE(12); i > 0; i -= 1) {
    const start = at;
    const kind = file[at] & 63;
    const version = file[at] >> 6;
    at += kind === 63 ? 5 : 1;
    const tag = file.subarray(start, at);
    let size;
    [size, at] = readLength(file, at);
    let stored = size;
    const outline = kind === KNOWN.glyf || kind === KNOWN.loca;
    if (outline ? version !== 3 : version !== 0) {
      [stored, at] = readLength(file, at);
    }
    tables.push({
      kind,
      tag,
      lengths: file.subarray(start + tag.length, at),
      size,
      stored,
    });
  }
  const data = brotliDecompressSync(
    file.subarray(at, at + file.readUInt32BE(20)),
  );
  let from = 0;
  for (const table of tables) {
    table.data = data.subarray(from, (from += table.stored));
  }
  if (from !== data.length) throw new Error("The tables do not fill the file");
  return tables;
}

function writeFont(file, tables) {
  const list = tables.flatMap(({ tag, lengths }) => [tag, lengths]);
  const data = Buffer.concat(tables.map((table) => table.data));
  const packed = brotliCompressSync(data, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT,
      [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
      [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
    },
  });
  const header = Buffer.from(file.subarray(0, HEADER));
  const body = Buffer.concat([header, ...list, packed]);
  const padded = Buffer.concat([body, Buffer.alloc(-body.length & 3)]);
  const unpacked = tables.reduce(
    (sum, { size }) => sum + 16 + ((size + 3) & ~3),
    12,
  );
  padded.writeUInt32BE(padded.length, 8);
  padded.writeUInt32BE(unpacked, 16);
  padded.writeUInt32BE(packed.length, 20);
  return padded;
}

/** The first version of the format packs each table alone. */
function renameWoff(file, font) {
  if (file.readUInt32BE(28) || file.readUInt32BE(40)) {
    throw new Error("Holds a metadata or private block, which would be lost");
  }
  const tables = [];
  for (let at = 44; tables.length < file.readUInt16BE(12); at += 20) {
    const from = file.readUInt32BE(at + 4);
    const stored = file.subarray(from, from + file.readUInt32BE(at + 8));
    const size = file.readUInt32BE(at + 12);
    tables.push({
      tag: file.toString("latin1", at, at + 4),
      from,
      stored,
      data: stored.length < size ? inflateSync(stored) : stored,
    });
  }
  const table = (tag) => tables.find((one) => one.tag === tag);
  const head = table("head");
  head.data = Buffer.from(head.data);
  if (head.data.readUInt32BE(8) !== fileChecksum(file, tables)) {
    throw new Error("The checksum was wrong before");
  }
  const names = table("name");
  names.data = renameTable(names.data, font);
  head.data.writeUInt32BE(fileChecksum(file, tables), 8);
  for (const changed of [names, head]) {
    const packed = deflateSync(changed.data, { level: 9 });
    changed.stored =
      packed.length < changed.data.length ? packed : changed.data;
  }

  const header = Buffer.from(file.subarray(0, 44));
  const list = Buffer.alloc(tables.length * 20);
  const body = [];
  let end = header.length + list.length;
  for (const one of [...tables].sort((a, b) => a.from - b.from)) {
    const at = tables.indexOf(one) * 20;
    list.write(one.tag, at, "latin1");
    list.writeUInt32BE(end, at + 4);
    list.writeUInt32BE(one.stored.length, at + 8);
    list.writeUInt32BE(one.data.length, at + 12);
    list.writeUInt32BE(tableChecksum(one), at + 16);
    body.push(padded(one.stored));
    end += body.at(-1).length;
  }
  header.writeUInt32BE(end, 8);
  header.writeUInt32BE(
    tables.reduce((sum, { data }) => sum + 16 + padded(data).length, 12),
    16,
  );
  return Buffer.concat([header, list, ...body]);
}

const padded = (bytes) =>
  Buffer.concat([bytes, Buffer.alloc(-bytes.length & 3)]);

function checksum(bytes) {
  let sum = 0;
  for (let at = 0; at < bytes.length; at += 4) {
    sum = (sum + bytes.readUInt32BE(at)) >>> 0;
  }
  return sum;
}

/** The one in `head` counts as 0, or it would hold itself. */
function tableChecksum({ tag, data }) {
  const bytes = padded(data);
  if (tag === "head") bytes.writeUInt32BE(0, 8);
  return checksum(bytes);
}

/** What `head` has to say for the font once it is unpacked. */
function fileChecksum(file, tables) {
  const count = tables.length;
  const power = Math.floor(Math.log2(count));
  const start = Buffer.alloc(12 + count * 16);
  file.copy(start, 0, 4, 8);
  start.writeUInt16BE(count, 4);
  start.writeUInt16BE(16 << power, 6);
  start.writeUInt16BE(power, 8);
  start.writeUInt16BE((count - (1 << power)) * 16, 10);
  let from = start.length;
  let sum = 0;
  for (const one of [...tables].sort((a, b) => a.from - b.from)) {
    const at = 12 + tables.indexOf(one) * 16;
    start.write(one.tag, at, "latin1");
    start.writeUInt32BE(tableChecksum(one), at + 4);
    start.writeUInt32BE(from, at + 8);
    start.writeUInt32BE(one.data.length, at + 12);
    from += padded(one.data).length;
    sum += tableChecksum(one);
  }
  return (0xb1b0afba - ((sum + checksum(start)) % 2 ** 32)) >>> 0;
}

function renameWoff2(file, font) {
  const tables = readFont(file);
  const names = tables.find(({ kind }) => kind === KNOWN.name);
  names.data = renameTable(names.data, font);
  names.size = names.data.length;
  names.lengths = writeLength(names.size);
  return writeFont(file, tables);
}

function rename(text, { name, was }) {
  for (const old of was) {
    for (const gap of [" ", "", "_"]) {
      const spelled = old.replaceAll(" ", gap);
      if (text.includes(spelled)) {
        return text.replaceAll(spelled, name.replaceAll(" ", gap)).trim();
      }
    }
  }
  return text;
}

function renameTable(table, font) {
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);
  if (table.readUInt16BE(0) !== 0) throw new Error("Unknown name table");
  const head = Buffer.from(table.subarray(0, 6 + count * 12));
  head.writeUInt16BE(head.length, 4);
  const texts = [];
  let end = 0;
  for (let at = 6; at < head.length; at += 12) {
    if (head.readUInt16BE(at) !== 3) throw new Error("Not a Windows name");
    const id = head.readUInt16BE(at + 6);
    const from = strings + head.readUInt16BE(at + 10);
    let text = Buffer.from(
      table.subarray(from, from + head.readUInt16BE(at + 8)),
    );
    if (!KEPT.has(id)) {
      const old = text.swap16().toString("utf16le");
      const renamed = rename(old, font);
      if (id === 1 && renamed === old) {
        throw new Error(`"${old}" is not one of: ${font.was.join(", ")}`);
      }
      text = Buffer.from(renamed, "utf16le").swap16();
    }
    head.writeUInt16BE(text.length, at + 8);
    head.writeUInt16BE(end, at + 10);
    end += text.length;
    texts.push(text);
  }
  return Buffer.concat([head, ...texts]);
}

const [key, from, to] = process.argv.slice(2);
const font = FONTS[key];
if (!font || !from || !to) {
  throw new Error(
    `node scripts/rename-font.mjs <${Object.keys(FONTS).join("|")}> <from> <to>`,
  );
}

const FORMATS = { wOFF: renameWoff, wOF2: renameWoff2 };

const file = readFileSync(from);
const renamed = FORMATS[file.toString("latin1", 0, 4)];
if (!renamed) throw new Error("Not a WOFF or WOFF2");
writeFileSync(to, renamed(file, font));
