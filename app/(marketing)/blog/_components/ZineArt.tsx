type Size = readonly [width: number, height: number];

const FOLDER = "/content/blog/zines";

/**
 * One drawing with its labels, exported from Figma for 1280 and for 390.
 * Without `phone` the same file serves both. Decorative art has an empty `alt`.
 */
export default function ZineArt({
  name,
  alt,
  size,
  phone,
  tablet,
  small,
  className = "",
  first = false,
}: {
  name: string;
  alt: string;
  size: Size;
  phone?: Size;
  /** 640 to 1023: a file of its own, or the one for 1280. Without it, `phone`. */
  tablet?: Size | "wide";
  /** Up to 374, only where the drawing for 390 cannot shrink. */
  small?: Size;
  className?: string;
  /** The cover, which is on the screen at once. */
  first?: boolean;
}) {
  const [width, height] = phone ?? size;
  const source = (media: string, ending: string, [across, down]: Size) => (
    <source
      media={media}
      srcSet={`${FOLDER}/${name}${ending}.svg`}
      width={across}
      height={down}
    />
  );

  return (
    <picture className={`block w-full ${className}`}>
      {phone
        ? source(
            tablet === "wide" ? "(min-width: 640px)" : "(min-width: 1024px)",
            "",
            size,
          )
        : null}
      {tablet && tablet !== "wide"
        ? source("(min-width: 640px)", "-tablet", tablet)
        : null}
      {small ? source("(max-width: 374px)", "-small", small) : null}
      <img
        src={`${FOLDER}/${name}${phone ? "-phone" : ""}.svg`}
        alt={alt}
        width={width}
        height={height}
        loading={first ? "eager" : "lazy"}
        className="block h-auto w-full"
      />
    </picture>
  );
}
