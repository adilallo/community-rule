/**
 * Strip GPS/author metadata from upload bytes. JPEG APP1, PNG text, WebP
 * EXIF/XMP, GIF comments, and PDF Info/XMP fields (overwritten in place so
 * xref offsets stay valid).
 */
export function stripImageMetadata(buffer: Buffer, mimeType: string): Buffer {
  const mime = mimeType.toLowerCase().split(";")[0]?.trim() ?? "";
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return stripJpegExif(buffer);
  }
  if (mime === "image/png") {
    return stripPngMetadata(buffer);
  }
  if (mime === "image/webp") {
    return stripWebpMetadata(buffer);
  }
  if (mime === "image/gif") {
    return stripGifComments(buffer);
  }
  if (mime === "application/pdf") {
    return stripPdfMetadata(buffer);
  }
  return buffer;
}

function stripJpegExif(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }
  const out: Buffer[] = [buffer.subarray(0, 2)];
  let i = 2;
  while (i + 3 < buffer.length) {
    if (buffer[i] !== 0xff) {
      out.push(buffer.subarray(i));
      break;
    }
    const marker = buffer[i + 1]!;
    if (marker === 0xda) {
      out.push(buffer.subarray(i));
      break;
    }
    if (marker === 0xd9) {
      out.push(buffer.subarray(i, i + 2));
      break;
    }
    if (marker >= 0xd0 && marker <= 0xd7) {
      out.push(buffer.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (marker === 0x01 || marker === 0xd8) {
      out.push(buffer.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 3 >= buffer.length) break;
    const size = buffer.readUInt16BE(i + 2);
    const next = i + 2 + size;
    if (size < 2 || next > buffer.length) {
      out.push(buffer.subarray(i));
      break;
    }
    const isApp1 = marker === 0xe1;
    const isApp13 = marker === 0xed;
    if (!isApp1 && !isApp13) {
      out.push(buffer.subarray(i, next));
    }
    i = next;
  }
  return Buffer.concat(out);
}

function stripPngMetadata(buffer: Buffer): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 16 || !buffer.subarray(0, 8).equals(sig)) {
    return buffer;
  }
  const skip = new Set(["tEXt", "iTXt", "zTXt", "eXIf", "tIME"]);
  const out: Buffer[] = [buffer.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(i);
    const type = buffer.subarray(i + 4, i + 8).toString("ascii");
    const chunkEnd = i + 12 + length;
    if (chunkEnd > buffer.length) {
      out.push(buffer.subarray(i));
      break;
    }
    if (!skip.has(type)) {
      out.push(buffer.subarray(i, chunkEnd));
    }
    i = chunkEnd;
    if (type === "IEND") break;
  }
  return Buffer.concat(out);
}

function stripWebpMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 12) return buffer;
  if (buffer.toString("ascii", 0, 4) !== "RIFF") return buffer;
  if (buffer.toString("ascii", 8, 12) !== "WEBP") return buffer;

  const out: Buffer[] = [buffer.subarray(0, 12)];
  let i = 12;
  while (i + 8 <= buffer.length) {
    const fourcc = buffer.toString("ascii", i, i + 4);
    const size = buffer.readUInt32LE(i + 4);
    let chunkEnd = i + 8 + size;
    if (chunkEnd > buffer.length) {
      out.push(buffer.subarray(i));
      break;
    }
    if (chunkEnd % 2 === 1) chunkEnd += 1;
    if (fourcc === "EXIF" || fourcc === "XMP ") {
      i = chunkEnd;
      continue;
    }
    if (fourcc === "VP8X" && size >= 1) {
      const chunk = Buffer.from(buffer.subarray(i, chunkEnd));
      // Clear EXIF (bit 3) and XMP (bit 2) flags.
      chunk[8] = chunk[8]! & ~(0b00001100);
      out.push(chunk);
    } else {
      out.push(buffer.subarray(i, chunkEnd));
    }
    i = chunkEnd;
  }
  const payload = Buffer.concat(out);
  if (payload.length >= 8) {
    payload.writeUInt32LE(payload.length - 8, 4);
  }
  return payload;
}

function stripGifComments(buffer: Buffer): Buffer {
  if (buffer.length < 6) return buffer;
  const header = buffer.toString("ascii", 0, 6);
  if (header !== "GIF87a" && header !== "GIF89a") return buffer;

  const out: Buffer[] = [buffer.subarray(0, 13)];
  let i = 13;
  if (buffer.length < 13) return buffer;
  const packed = buffer[10]!;
  if (packed & 0x80) {
    const tableSize = 3 * (1 << ((packed & 0x07) + 1));
    out[0] = buffer.subarray(0, 13 + tableSize);
    i = 13 + tableSize;
  }

  while (i < buffer.length) {
    const b = buffer[i]!;
    if (b === 0x3b) {
      out.push(buffer.subarray(i, i + 1));
      break;
    }
    if (b === 0x2c) {
      if (i + 10 > buffer.length) {
        out.push(buffer.subarray(i));
        break;
      }
      const imgPacked = buffer[i + 9]!;
      let headerEnd = i + 10;
      if (imgPacked & 0x80) {
        headerEnd += 3 * (1 << ((imgPacked & 0x07) + 1));
      }
      const dataStart = headerEnd;
      let j = dataStart;
      if (j >= buffer.length) {
        out.push(buffer.subarray(i));
        break;
      }
      j += 1;
      while (j < buffer.length && buffer[j] !== 0) {
        j += 1 + buffer[j]!;
      }
      j += 1;
      out.push(buffer.subarray(i, Math.min(j, buffer.length)));
      i = j;
      continue;
    }
    if (b === 0x21) {
      if (i + 2 > buffer.length) {
        out.push(buffer.subarray(i));
        break;
      }
      const label = buffer[i + 1]!;
      let j = i + 2;
      while (j < buffer.length && buffer[j] !== 0) {
        j += 1 + buffer[j]!;
      }
      j += 1;
      if (label !== 0xfe) {
        out.push(buffer.subarray(i, Math.min(j, buffer.length)));
      }
      i = j;
      continue;
    }
    out.push(buffer.subarray(i));
    break;
  }
  return Buffer.concat(out);
}

function stripPdfMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    return buffer;
  }
  const out = Buffer.from(buffer);
  blankPdfNameStrings(out);
  blankMarkedRange(out, Buffer.from("<?xpacket"), Buffer.from("<?xpacket end"));
  return out;
}

function blankPdfNameStrings(buf: Buffer): void {
  const keys = [
    "/Author",
    "/Creator",
    "/Producer",
    "/Keywords",
    "/Subject",
    "/Title",
    "/ModDate",
    "/CreationDate",
  ];
  for (const key of keys) {
    const needle = Buffer.from(key, "latin1");
    let from = 0;
    while (from < buf.length) {
      const at = buf.indexOf(needle, from);
      if (at < 0) break;
      let i = at + needle.length;
      while (i < buf.length && (buf[i] === 0x20 || buf[i] === 0x0d || buf[i] === 0x0a)) {
        i += 1;
      }
      if (buf[i] === 0x28) {
        const start = i + 1;
        i += 1;
        while (i < buf.length) {
          if (buf[i] === 0x5c) {
            i += 2;
            continue;
          }
          if (buf[i] === 0x29) break;
          i += 1;
        }
        buf.fill(0x20, start, i);
      }
      from = at + needle.length;
    }
  }
}

function blankMarkedRange(buf: Buffer, startMark: Buffer, endMark: Buffer): void {
  let from = 0;
  while (from < buf.length) {
    const start = buf.indexOf(startMark, from);
    if (start < 0) return;
    const end = buf.indexOf(endMark, start + startMark.length);
    if (end < 0) return;
    const close = buf.indexOf(Buffer.from("?>"), end);
    const rangeEnd = close < 0 ? end + endMark.length : close + 2;
    buf.fill(0x20, start, Math.min(rangeEnd, buf.length));
    from = rangeEnd;
  }
}
