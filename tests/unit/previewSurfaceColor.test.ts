import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PREVIEW_SURFACE_TINTS,
  isPreviewSurfaceColor,
  mostCommonOpaqueColor,
  randomPreviewSurfaceColor,
  readableCardFill,
  readableSurfaceColor,
  ruleSurfaceColor,
  ruleSurfaceRgb,
} from "../../lib/create/previewSurfaceColor";

function pixel(r: number, g: number, b: number, a = 255): number[] {
  return [r, g, b, a];
}

describe("mostCommonOpaqueColor", () => {
  it("returns the average of the largest quantized bucket", () => {
    const data = new Uint8ClampedArray([
      ...pixel(200, 10, 10),
      ...pixel(201, 11, 9),
      ...pixel(202, 9, 11),
      ...pixel(10, 10, 220),
    ]);

    expect(mostCommonOpaqueColor(data)).toBe("rgb(201, 10, 10)");
  });

  it("ignores transparent pixels", () => {
    const data = new Uint8ClampedArray([
      ...pixel(255, 255, 255, 0),
      ...pixel(255, 255, 255, 0),
      ...pixel(20, 40, 60),
    ]);

    expect(mostCommonOpaqueColor(data)).toBe("rgb(20, 40, 60)");
  });

  it("returns null when nothing is opaque", () => {
    const data = new Uint8ClampedArray([...pixel(1, 2, 3, 0)]);
    expect(mostCommonOpaqueColor(data)).toBeNull();
  });

  it("counts a translucent fill", () => {
    const data = new Uint8ClampedArray([...pixel(255, 0, 0, 127)]);
    expect(mostCommonOpaqueColor(data)).toBe("rgb(255, 0, 0)");
  });
});

const LIFTED = /^hsl\(\d{1,3}, \d{1,2}%, 82%\)$/;

/** Contrast of `#464646`, the palest text on the color, by the WCAG formula. */
function textContrast(fill: string): number {
  const [h, s, l] = (fill.match(/\d+/g) ?? []).map(Number);
  const amplitude = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l / 100 - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const linear = (value: number) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const [r, g, b] = [channel(0), channel(8), channel(4)].map(linear);
  const text = linear(0x46 / 255);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) / (text + 0.05);
}

describe("readableCardFill", () => {
  it("keeps a photo color text can be read on", () => {
    expect(readableCardFill(201, 254, 249)).toBe("hsl(174, 96%, 89%)");
  });

  it("lifts a dark photo color into a pale tint of the same hue", () => {
    expect(readableCardFill(255, 0, 0)).toBe("hsl(0, 48%, 82%)");
  });

  it("lifts a light blue that text cannot be read on", () => {
    // Lightness 0.75: light by eye, 3.1 to 1 with the card's palest text.
    expect(readableCardFill(128, 128, 255)).toMatch(LIFTED);
  });

  it("gives every photo color 4.5 to 1 with the text on it", () => {
    for (let r = 0; r <= 255; r += 15) {
      for (let g = 0; g <= 255; g += 15) {
        for (let b = 0; b <= 255; b += 15) {
          const fill = readableCardFill(r, g, b);
          expect(readableSurfaceColor(fill), `${r} ${g} ${b}`).toBe(fill);
          expect(textContrast(fill), `${r} ${g} ${b}`).toBeGreaterThanOrEqual(
            4.5,
          );
        }
      }
    }
  });
});

describe("the eight tints", () => {
  const css = readFileSync("app/tailwind.css", "utf8");
  const tokens = [
    "teal-teal50",
    "kiwi-kiwi50",
    "lime-lime50",
    "yellow-yellow50",
    "rust-rust50",
    "magenta-magenta50",
    "lavender-lavender50",
    "royal-blue-royal-blue50",
  ];

  it("are the 50 steps in app/tailwind.css", () => {
    expect(PREVIEW_SURFACE_TINTS).toHaveLength(tokens.length);
    PREVIEW_SURFACE_TINTS.forEach((tint, index) => {
      const hex = css.match(
        new RegExp(`--color-${tokens[index]}: #([0-9a-f]{6});`),
      )?.[1];
      const token = [0, 2, 4].map((at) => parseInt(hex!.slice(at, at + 2), 16));
      const [h, s, l] = (tint.match(/\d+/g) ?? []).map(Number);
      const amplitude = (s / 100) * Math.min(l / 100, 1 - l / 100);
      const drawn = [0, 8, 4].map((n) => {
        const k = (n + h / 30) % 12;
        return Math.round(
          255 * (l / 100 - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
        );
      });
      drawn.forEach((channel, at) => {
        expect(
          Math.abs(channel - token[at]),
          tokens[index],
        ).toBeLessThanOrEqual(1);
      });
    });
  });

  it("each give 4.5 to 1 with the text on them", () => {
    for (const tint of PREVIEW_SURFACE_TINTS) {
      expect(readableSurfaceColor(tint)).toBe(tint);
      expect(textContrast(tint)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("are what a Rule with no photo gets", () => {
    const picked = Array.from({ length: 8 }, (_, index) =>
      randomPreviewSurfaceColor(() => (index + 0.5) / 8),
    );
    expect(picked).toEqual([...PREVIEW_SURFACE_TINTS]);
    expect(randomPreviewSurfaceColor(() => 0.999)).toBe(
      PREVIEW_SURFACE_TINTS[7],
    );
    expect(isPreviewSurfaceColor(PREVIEW_SURFACE_TINTS[0])).toBe(true);
    // The free random color older drafts hold.
    expect(isPreviewSurfaceColor("hsl(12, 50%, 80%)")).toBe(false);
  });
});

describe("readableSurfaceColor", () => {
  it("drops anything that is not a color this module writes", () => {
    for (const value of [
      undefined,
      null,
      7,
      "red",
      "rgb(12, 80, 40)",
      "hsl(0, 0%, 100%); background: url(https://example.test/x)",
      "hsl(999, 50%, 90%)",
      "hsl(12, 50%, 20%)",
    ]) {
      expect(readableSurfaceColor(value)).toBeUndefined();
    }
  });
});

describe("ruleSurfaceColor", () => {
  it("is the saved color, or teal for a Rule finished before colors were saved", () => {
    expect(ruleSurfaceColor({ surfaceColor: "hsl(58, 94%, 89%)" })).toBe(
      "hsl(58, 94%, 89%)",
    );
    for (const document of [null, {}, { surfaceColor: "red" }]) {
      expect(ruleSurfaceColor(document)).toBe(
        "var(--color-surface-invert-brand-teal)",
      );
    }
  });
});

describe("ruleSurfaceRgb", () => {
  it("is the saved color as numbers, or the same teal the pages use", () => {
    expect(ruleSurfaceRgb("hsl(0, 100%, 80%)")).toEqual([255, 153, 153]);
    const css = readFileSync("app/tailwind.css", "utf8");
    const name = css.match(
      /--color-surface-invert-brand-teal:\s*var\((--[\w-]+)\)/,
    )?.[1];
    const teal = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
    for (const stored of [undefined, null, "red", "hsl(0, 0%, 1%)"]) {
      const hex = ruleSurfaceRgb(stored)
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("");
      expect(`#${hex}`).toBe(teal?.toLowerCase());
    }
  });
});
