import messages from "../../../../messages/en/index";
import {
  getAssetPath,
  pressImagePath,
  pressImagesZipPath,
} from "../../../../lib/assetUtils";
import Button from "../../../components/buttons/Button";

const { images } = messages.pages.press;

function PictureGroup({
  label,
  items,
  height,
  className,
}: {
  label: string;
  items: { slug: string; caption: string; alt: string }[];
  /** Beside a width of 480. */
  height: number;
  className: string;
}) {
  return (
    <div className="flex flex-col gap-[var(--space-600)]">
      <h3 className="text-x-small-uppercase uppercase text-[var(--color-content-default-tertiary)]">
        {label}
      </h3>
      <div className="grid gap-[var(--space-600)] md:grid-cols-2 lg:grid-cols-3">
        {items.map(({ slug, caption, alt }) => {
          const src = getAssetPath(pressImagePath(slug));
          const srcLarge = getAssetPath(pressImagePath(`${slug}-2x`));
          return (
            <figure
              key={slug}
              className="flex min-w-0 flex-col gap-[var(--space-300)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                srcSet={`${src} 480w, ${srcLarge} 1120w`}
                sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 92vw"
                alt={alt}
                width={480}
                height={height}
                loading="lazy"
                className={`h-auto w-full ${className}`}
              />
              <figcaption className="text-small-paragraph text-[var(--color-content-default-secondary)]">
                {caption}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

/** Figma: "Section / Press Images" (24810:39764). */
export default function PressImages() {
  return (
    <section
      id="press-images"
      aria-labelledby="press-images-title"
      className="page-container flex scroll-mt-28 flex-col gap-[var(--space-1200)] py-[var(--space-1200)] md:py-[var(--space-1800)] lg:py-[var(--space-2400)]"
    >
      <div className="flex flex-col gap-[var(--space-400)]">
        <h2
          id="press-images-title"
          className="font-bricolage-grotesque text-[length:28px]/[40px] font-bold text-[var(--color-content-default-primary)] md:text-large-heading"
        >
          {images.title}
        </h2>
        <div className="flex flex-col gap-[var(--space-400)] md:flex-row md:items-baseline md:justify-between md:gap-[var(--space-800)]">
          <p className="text-large-paragraph text-[var(--color-content-default-secondary)] md:max-w-[560px]">
            {images.body}
          </p>
          <Button
            href={getAssetPath(pressImagesZipPath())}
            buttonType="outline"
            size="large"
            className="shrink-0 self-end md:self-auto"
          >
            {images.download}
          </Button>
        </div>
      </div>
      <PictureGroup
        {...images.shareImages}
        height={252}
        className="rounded-[var(--radius-400)]"
      />
      <PictureGroup
        {...images.screenshots}
        height={300}
        className="rounded-[var(--radius-300)] border border-[var(--color-border-default-tertiary)]"
      />
    </section>
  );
}
