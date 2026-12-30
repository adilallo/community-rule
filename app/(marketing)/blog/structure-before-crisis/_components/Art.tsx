/** Pixels in the files, twice the size they show at. A number is a series. */
const SIZES = {
  apart: [700, 550],
  arms: [1042, 2084],
  barn: [1520, 2103],
  booth: [967, 1517],
  box: [1120, 830],
  camp: [1120, 856],
  circle: [2560, 1978],
  class: [2333, 1413],
  cloth: [3840, 1839],
  "cloth-small": [2112, 1839],
  "communityrule-pink": [380, 52],
  council: [3150, 1353],
  "cu-boulder-pink": [360, 167],
  cutter: [1520, 1326],
  delegates: [2225, 1492],
  dots: [567, 758],
  hands: [2560, 1428],
  inspectors: [1520, 1263],
  key: [2560, 1978],
  "key-small": [1314, 916],
  line: [200, 36],
  listening: [1240, 751],
  measure: [1440, 1244],
  "mutual-aid-colorado": [600, 468],
  "mutual-aid-colorado-pink": [240, 187],
  nest: [830, 1460],
  net: [2560, 1978],
  "net-small": [960, 773],
  pickets: [1280, 1382],
  piece: [208, 166],
  plates: [1120, 1164],
  practice: [600, 32],
  rule: [556, 2183],
  sewing: [1520, 960],
  shears: [2560, 1978],
  sign: [168, 168],
  signatures: [950, 156],
  stairs: [1400, 1122],
  stitch: [140, 32],
  table: [3000, 2064],
  tear: [3840, 519],
  tent: [2432, 1856],
  "tent-small": [780, 1080],
  "title-piece": [1520, 1257],
  wheel: [1440, 1244],
} as const satisfies Record<string, readonly [number, number]>;

type Series = "box" | "line" | "piece" | "practice" | "sign" | "stitch";
export type ArtName =
  | Exclude<keyof typeof SIZES, Series>
  | `${Series}-${number}`;

/** One of the zine's pictures. Without `alt` it is decoration. */
export default function Art({
  name,
  alt = "",
  first = false,
  className = "h-auto w-full",
}: {
  name: ArtName;
  alt?: string;
  /** Load now, for a picture at the top of the page. */
  first?: boolean;
  className?: string;
}) {
  const [width, height] =
    SIZES[name.replace(/-\d+$/, "") as keyof typeof SIZES];

  return (
    // eslint-disable-next-line @next/next/no-img-element -- already at its size, two or three colors
    <img
      src={`/content/blog/zines/structure-${name}.webp`}
      alt={alt}
      width={width}
      height={height}
      loading={first ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
