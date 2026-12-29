import sharp, { type Metadata, type Sharp } from "sharp";

const FORMATS = new Set(["jpeg", "png", "webp", "gif"]);

/** Width times height. */
const MAX_PIXELS = 50_000_000;
/** For pictures that are read as a whole before they are made smaller. */
const MAX_PIXELS_READ_WHOLE = 13_000_000;

// A logo is read once per PDF or email, so nothing is gained by keeping it.
sharp.cache(false);

function isWithinLimits(picture: Metadata): boolean {
  const { format, width, height, depth, isProgressive } = picture;
  const pixels = width * height;
  if (!isProgressive && (format === "jpeg" || format === "png")) {
    return pixels <= MAX_PIXELS;
  }
  // 4:2:0 keeps two of its three colors at a quarter of the size.
  const fullColors =
    picture.chromaSubsampling === "4:2:0" ? 1.5 : picture.channels;
  const weight =
    format === "jpeg" ? fullColors / 1.5 : depth === "ushort" ? 2 : 1;
  return pixels * weight <= MAX_PIXELS_READ_WHOLE;
}

async function openLogo(path: string): Promise<Sharp | null> {
  const picture = await sharp(path, { limitInputPixels: false }).metadata();
  if (!FORMATS.has(picture.format) || !isWithinLimits(picture)) return null;
  return sharp(path);
}

/** On the process, because each route can be built with its own copy of this file. */
const line = globalThis as unknown as { lastLogo?: Promise<void> };

/**
 * Makes one logo at a time, whoever asks. `null` when the file is no photo type
 * or its dimensions are over the limit.
 */
export function convertLogo(
  path: string,
  convert: (_logo: Sharp) => Promise<Buffer>,
): Promise<Buffer | null> {
  const converted = (line.lastLogo ?? Promise.resolve()).then(async () => {
    const logo = await openLogo(path);
    return logo && convert(logo);
  });
  line.lastLogo = converted.then(
    () => {},
    () => {},
  );
  return converted;
}
