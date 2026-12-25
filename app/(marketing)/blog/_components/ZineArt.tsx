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
  className = "",
  first = false,
}: {
  name: string;
  alt: string;
  size: Size;
  phone?: Size;
  className?: string;
  /** The cover, which is on the screen at once. */
  first?: boolean;
}) {
  const [width, height] = phone ?? size;

  return (
    <picture className={`block w-full ${className}`}>
      {phone ? (
        <source
          media="(min-width: 1024px)"
          srcSet={`${FOLDER}/${name}.svg`}
          width={size[0]}
          height={size[1]}
        />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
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
