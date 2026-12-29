const QUANTIZE_SHIFT = 4;
/** Ignore only fully clear pixels so a translucent logo fill still counts. */
const MIN_ALPHA = 16;
/** A photo color too dark for the card's text is lifted to this. */
const CARD_FILL_LIGHTNESS = 0.82;
const CARD_FILL_MAX_SATURATION = 0.48;
/** `--color-content-invert-tertiary`, the palest text drawn on the color. */
const PALEST_TEXT_CHANNEL = 0x46;
/** 4.5 to 1, with room for a browser rounding each channel. */
const MIN_TEXT_CONTRAST = 4.55;

/**
 * The 50 steps of teal, kiwi, lime, yellow, rust, magenta, lavender and royal
 * blue in `app/tailwind.css`. Saved drafts accept only whole-number `hsl(...)`,
 * so each is the nearest one, at most 1 of 255 away from its token.
 */
export const PREVIEW_SURFACE_TINTS = [
  "hsl(174, 97%, 89%)",
  "hsl(145, 92%, 89%)",
  "hsl(72, 92%, 89%)",
  "hsl(58, 94%, 89%)",
  "hsl(6, 90%, 91%)",
  "hsl(341, 87%, 93%)",
  "hsl(259, 86%, 93%)",
  "hsl(234, 96%, 89%)",
] as const;

function rgbToHsl(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h / 6, s, l };
}

function hueChannel(p: number, q: number, t: number): number {
  let channel = t;
  if (channel < 0) channel += 1;
  if (channel > 1) channel -= 1;
  if (channel < 1 / 6) return p + (q - p) * 6 * channel;
  if (channel < 1 / 2) return q;
  if (channel < 2 / 3) return p + (q - p) * (2 / 3 - channel) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const value = Math.round(l * 255);
    return [value, value, value];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hueChannel(p, q, h + 1 / 3) * 255),
    Math.round(hueChannel(p, q, h) * 255),
    Math.round(hueChannel(p, q, h - 1 / 3) * 255),
  ];
}

function luminance(channels: readonly number[]): number {
  const [r, g, b] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const PALEST_TEXT_LUMINANCE = luminance([
  PALEST_TEXT_CHANNEL,
  PALEST_TEXT_CHANNEL,
  PALEST_TEXT_CHANNEL,
]);

const STORED_SURFACE_COLOR = /^hsl\((\d{1,3}), (\d{1,3})%, (\d{1,3})%\)$/;

/**
 * `value` when it is a color this module writes and text on it is readable.
 * Anything read from a saved Rule goes through here before it reaches a style.
 */
export function readableSurfaceColor(value: unknown): string | undefined {
  const match =
    typeof value === "string" ? value.match(STORED_SURFACE_COLOR) : null;
  if (!match) return undefined;
  const [h, s, l] = match.slice(1).map(Number);
  if (h > 360 || s > 100 || l > 100) return undefined;
  const fill = luminance(hslToRgb(h / 360, s / 100, l / 100));
  const contrast = (fill + 0.05) / (PALEST_TEXT_LUMINANCE + 0.05);
  return contrast >= MIN_TEXT_CONTRAST ? match[0] : undefined;
}

/** The color behind a finished Rule. Rules finished before colors were saved keep teal. */
export function ruleSurfaceColor(document: unknown): string {
  const stored =
    document && typeof document === "object" && "surfaceColor" in document
      ? document.surfaceColor
      : undefined;
  return (
    readableSurfaceColor(stored) ?? "var(--color-surface-invert-brand-teal)"
  );
}

/** `--color-surface-invert-brand-teal` in `app/tailwind.css`, for a file with no styles. */
const TEAL_50: [number, number, number] = [0xc9, 0xfe, 0xf9];

/** `ruleSurfaceColor` as red, green and blue, for a drawing that has no CSS. */
export function ruleSurfaceRgb(stored: unknown): [number, number, number] {
  const match = readableSurfaceColor(stored)?.match(STORED_SURFACE_COLOR);
  if (!match) return TEAL_50;
  const [h, s, l] = match.slice(1).map(Number);
  return hslToRgb(h / 360, s / 100, l / 100);
}

function storedHsl(h: number, s: number, l: number): string {
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

/**
 * Keep a photo color the card's text can be read on. Lift any other to a pale
 * tint of the same hue.
 */
export function readableCardFill(r: number, g: number, b: number): string {
  const { h, s, l } = rgbToHsl(r, g, b);
  return (
    readableSurfaceColor(storedHsl(h, s, l)) ??
    storedHsl(h, Math.min(s, CARD_FILL_MAX_SATURATION), CARD_FILL_LIGHTNESS)
  );
}

/**
 * Most common opaque color in `data` (RGBA). Nearby shades share a bucket
 * so a logo’s main fill wins over anti-aliased edges. Returns `null` when
 * every pixel is transparent.
 */
export function mostCommonOpaqueColor(data: Uint8ClampedArray): string | null {
  const buckets = new Map<
    number,
    { count: number; r: number; g: number; b: number }
  >();

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3] ?? 0;
    if (alpha < MIN_ALPHA) continue;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const key =
      ((r >> QUANTIZE_SHIFT) << 8) |
      ((g >> QUANTIZE_SHIFT) << 4) |
      (b >> QUANTIZE_SHIFT);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.count += 1;
      bucket.r += r;
      bucket.g += g;
      bucket.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  }

  let best: { count: number; r: number; g: number; b: number } | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.count > best.count) best = bucket;
  }
  if (!best || best.count === 0) return null;

  const r = Math.round(best.r / best.count);
  const g = Math.round(best.g / best.count);
  const b = Math.round(best.b / best.count);
  return `rgb(${r}, ${g}, ${b})`;
}

/** One of the eight tints, for a Rule with no photo. */
export function randomPreviewSurfaceColor(
  random: () => number = Math.random,
): string {
  return PREVIEW_SURFACE_TINTS[
    Math.floor(random() * PREVIEW_SURFACE_TINTS.length)
  ];
}

/**
 * True for one of the eight tints. False for a photo's color, and for the
 * free random color older drafts hold, so both are picked again without a photo.
 */
export function isPreviewSurfaceColor(value: string): boolean {
  return (PREVIEW_SURFACE_TINTS as readonly string[]).includes(value);
}

function imageNeedsCors(url: string): boolean {
  if (
    url.startsWith("/") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return false;
  }
  try {
    return new URL(url, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    if (imageNeedsCors(url)) img.crossOrigin = "anonymous";
    img.src = url;
  });
}

/** Downscale `url` and return its most common opaque color, or `null`. */
export async function dominantColorFromImageUrl(
  url: string,
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const img = await loadImage(url);
  if (!img) return null;

  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(img, 0, 0, size, size);

  try {
    const raw = mostCommonOpaqueColor(
      context.getImageData(0, 0, size, size).data,
    );
    if (!raw) return null;
    const match = raw.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
    if (!match) return raw;
    return readableCardFill(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
    );
  } catch {
    return null;
  }
}
