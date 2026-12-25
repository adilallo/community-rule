import type { ReactNode } from "react";

/** The place of a picture until its art is exported from Figma. */
export default function ZineArt({
  name,
  alt,
  children,
}: {
  name: string;
  alt: string;
  children?: ReactNode;
}) {
  return (
    <figure className="my-[1.5em]" data-art={name}>
      <div
        role="img"
        aria-label={alt}
        className="aspect-[3/2] w-full border border-dashed border-current"
      />
      {children ? (
        <figcaption className="mt-[0.5em] text-small-paragraph">
          {children}
        </figcaption>
      ) : null}
    </figure>
  );
}
