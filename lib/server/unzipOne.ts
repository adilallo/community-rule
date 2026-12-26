import { createInflateRaw } from "node:zlib";

const END_OF_ZIP = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
const ENTRY = 0x02014b50;
const DEFLATED = 8;

/** Streams one file out of a zip, so its full size is never held in memory. */
export async function* unzipOne(
  zip: Buffer,
  name: string,
): AsyncGenerator<Uint8Array> {
  const end = zip.lastIndexOf(END_OF_ZIP);
  if (end < 0) throw new Error("The zip file is not complete.");
  let at = zip.readUInt32LE(end + 16);
  while (at < end && zip.readUInt32LE(at) === ENTRY) {
    const nameLength = zip.readUInt16LE(at + 28);
    if (zip.toString("utf8", at + 46, at + 46 + nameLength) !== name) {
      at +=
        46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
      continue;
    }
    if (zip.readUInt16LE(at + 10) !== DEFLATED) break;
    const packed = zip.readUInt32LE(at + 20);
    const size = zip.readUInt32LE(at + 24);
    const local = zip.readUInt32LE(at + 42);
    const data =
      local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const inflate = createInflateRaw();
    inflate.end(zip.subarray(data, data + packed));
    let read = 0;
    for await (const chunk of inflate) {
      read += (chunk as Buffer).length;
      yield chunk as Buffer;
    }
    if (read !== size) throw new Error("The zip file is not complete.");
    return;
  }
  throw new Error(`The zip file has no readable ${name}.`);
}
