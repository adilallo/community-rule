import type { ReactNode } from "react";
import messages from "../../../../messages/en/index";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import { governanceTemplateIconPath } from "../../../../lib/templates/governanceTemplateCatalog";

const { images } = messages.pages.press;

function ShareImage({
  className,
  caption,
  children,
}: {
  className: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-[var(--space-300)]">
      <div
        className={`flex min-h-[166px] flex-1 flex-col rounded-[var(--radius-400)] p-[var(--space-600)] text-[var(--color-content-invert-primary)] md:min-h-[190px] ${className}`}
      >
        {children}
      </div>
      <figcaption className="text-small-paragraph text-[var(--color-content-default-secondary)]">
        {caption}
      </figcaption>
    </figure>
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
        <p className="text-large-paragraph text-[var(--color-content-default-secondary)]">
          {images.body}
        </p>
      </div>
      <div className="flex flex-col gap-[var(--space-600)]">
        <h3 className="text-x-small-uppercase uppercase text-[var(--color-content-default-tertiary)]">
          {images.label}
        </h3>
        <div className="grid gap-[var(--space-400)] md:grid-cols-2 md:gap-[var(--space-600)] lg:grid-cols-3">
          <ShareImage
            caption={images.finding.caption}
            className="justify-between gap-[var(--space-400)] bg-[var(--color-surface-invert-brand-primary)]"
          >
            <p className="font-bricolage-grotesque text-x-small-display">
              {images.finding.text}
            </p>
            <p className="flex items-center gap-[var(--space-200)] font-bricolage-grotesque text-xx-small-display">
              {images.finding.mark}
              {/* eslint-disable-next-line @next/next/no-img-element -- brand mark */}
              <img
                src={getAssetPath(ASSETS.LOGO)}
                alt=""
                className="size-[22px] brightness-0"
              />
            </p>
          </ShareImage>
          <ShareImage
            caption={images.template.caption}
            className="items-center justify-center gap-[var(--space-400)] bg-[var(--color-surface-invert-brand-teal)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- template mark */}
            <img
              src={getAssetPath(governanceTemplateIconPath(images.template.slug))}
              alt=""
              className="size-[64px]"
            />
            <p className="font-bricolage-grotesque text-small-heading">
              {images.template.text}
            </p>
          </ShareImage>
        </div>
      </div>
    </section>
  );
}
